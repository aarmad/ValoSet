import Image from 'next/image';
import { useState, useMemo } from 'react';
import { Weapon, Skin } from '@/lib/types';
import { useData } from '@/context/DataContext';
import { useFavorites } from '@/hooks/useFavorites';
import { IconDice, IconStar } from '@/components/icons';


type SkinListProps = {
    weapon: Weapon;
    ownedLevelIDs: string[];
    ownedChromaIDs: string[];
    onSkinSelect: (skin: Skin) => void;
    // Set this weapon to the native "Random Favorite" (grey icon; VALORANT
    // randomizes among the player's favorited skins for the weapon).
    onRandomFavoriteSelect: () => void;
    show: boolean;
    onClose: () => void;
};

export default function SkinList({ weapon, ownedLevelIDs, ownedChromaIDs, onSkinSelect, onRandomFavoriteSelect, show, onClose }: SkinListProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [randomMode, setRandomMode] = useState(false);
    const { contentTiers } = useData();

    // In-game favorites (chroma UUIDs) — only fetched while the random picker is open.
    const favorites = useFavorites(show && randomMode);

    const tierRankMap = useMemo(() => {
        return contentTiers.reduce((acc, tier) => {
            acc[tier.uuid] = tier.rank;
            return acc;
        }, {} as Record<string, number>);
    }, [contentTiers]);

    const ownedSkins = useMemo(() => {
        const skins = weapon.skins
            .filter(skin => {
                const hasOwnedLevel = skin.levels.some(level => ownedLevelIDs.includes(level.uuid));
                const hasOwnedChroma = skin.chromas.some(chroma => ownedChromaIDs.includes(chroma.uuid));
                return (hasOwnedLevel || hasOwnedChroma);
            });

        skins.sort((a, b) => {
            const rankA = tierRankMap[a.contentTierUuid || ''] || 0;
            const rankB = tierRankMap[b.contentTierUuid || ''] || 0;
            if (rankB !== rankA) {
                return rankB - rankA;
            }
            return a.displayName.localeCompare(b.displayName);
        });

        return skins;
    }, [weapon.skins, ownedLevelIDs, ownedChromaIDs, tierRankMap]);

    const filteredSkins = useMemo(() => {
        return ownedSkins.filter(skin =>
            skin.displayName.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [ownedSkins, searchTerm]);

    // A skin is "favorited" if any of its chromas is in the in-game favorites.
    const isSkinFaved = (skin: Skin) => skin.chromas.some(c => favorites.has(c.uuid));
    const favedCount = useMemo(
        () => ownedSkins.filter(isSkinFaved).length,
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [ownedSkins, favorites.ids],
    );

    if (!show) {
        return null;
    }

    const handleClose = () => {
        setSearchTerm("");
        setRandomMode(false);
        onClose();
    }

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            handleClose();
        }
    };

    // Star / unstar a skin in-game (favoriting its base chroma). Unstarring
    // removes every favorited chroma of the skin so the state fully clears.
    const toggleSkinFavorite = (skin: Skin) => {
        if (isSkinFaved(skin)) {
            skin.chromas.filter(c => favorites.has(c.uuid)).forEach(c => favorites.remove(c.uuid));
        } else {
            favorites.add(skin.chromas[0].uuid);
        }
    };

    const handleCardClick = (skin: Skin) => {
        if (randomMode) {
            toggleSkinFavorite(skin);
        } else {
            onSkinSelect(skin);
        }
    };

    const applyRandomFavorite = () => {
        onRandomFavoriteSelect();
        handleClose();
    };

    return (
        <div className="modal" style={{ display: 'block', backgroundColor: 'rgba(10,14,17,0.75)', backdropFilter: 'blur(6px)' }} onClick={handleBackdropClick}>
            <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">Skins for {weapon.displayName}</h5>
                        <button type="button" className="btn-close" onClick={handleClose}></button>
                    </div>
                    <div className="modal-body">
                        {ownedSkins.length === 0 ? (
                            <p>You don&apos;t own any skins for this weapon.</p>
                        ) : (
                            <>
                                <div className="mb-3 d-flex gap-2 align-items-center">
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Search skins..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    <button
                                        type="button"
                                        className={`btn btn-sm flex-shrink-0 d-inline-flex align-items-center gap-1 ${randomMode ? 'btn-primary' : 'btn-outline-secondary'}`}
                                        onClick={() => setRandomMode(v => !v)}
                                        title="Étoile plusieurs skins ; VALORANT en tire un au hasard chaque partie."
                                    >
                                        <IconDice size={13} /> Random Favorite
                                    </button>
                                </div>
                                {randomMode && (
                                    <div className="mb-3 d-flex flex-wrap gap-2 align-items-center justify-content-between">
                                        <small className="text-muted">
                                            Étoile les skins à inclure — VALORANT tire au sort parmi eux à chaque partie.
                                            {favorites.loading ? ' (chargement des favoris…)' : ` (${favedCount} étoilé${favedCount > 1 ? 's' : ''} pour cette arme)`}
                                        </small>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1 flex-shrink-0"
                                            onClick={applyRandomFavorite}
                                            disabled={favedCount === 0}
                                            title={favedCount === 0 ? 'Étoile au moins un skin' : 'Mettre cette arme en Random Favorite'}
                                        >
                                            <IconDice size={13} /> Mettre en Random Favorite
                                        </button>
                                    </div>
                                )}
                                <div style={{ maxHeight: '60vh', overflowY: 'auto', overflowX: 'hidden', padding: '1rem' }}>
                                    {filteredSkins.length === 0 ? (
                                        <p>No skins found matching your search.</p>
                                    ) : (
                                        <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">
                                            {filteredSkins.map((skin) => {
                                                const faved = randomMode && isSkinFaved(skin);
                                                const busy = randomMode && skin.chromas.some(c => favorites.isPending(c.uuid));
                                                return (
                                                    <div key={skin.uuid} className="col" onClick={() => !busy && handleCardClick(skin)}>
                                                        <div
                                                            className="card h-100 card-hover position-relative"
                                                            style={faved ? { borderColor: 'var(--pulse)', borderWidth: 2, opacity: busy ? 0.6 : 1 } : { opacity: busy ? 0.6 : 1 }}
                                                        >
                                                            {randomMode && (
                                                                <span
                                                                    className="position-absolute top-0 end-0 m-1 d-inline-flex align-items-center justify-content-center rounded-circle"
                                                                    style={{
                                                                        width: 24, height: 24, zIndex: 1,
                                                                        background: faved ? 'var(--pulse)' : 'rgba(0,0,0,0.6)',
                                                                        color: '#fff',
                                                                        border: '1px solid rgba(255,255,255,0.4)',
                                                                    }}
                                                                    title={faved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                                                                >
                                                                    <IconStar size={13} filled={faved} />
                                                                </span>
                                                            )}
                                                            <Image src={skin.chromas[0].fullRender || skin.displayIcon} alt={skin.displayName} className="card-img-top" width={100} height={100} style={{ objectFit: 'contain' }} />
                                                            <div className="card-body p-2">
                                                                <p className="card-text text-center small">{skin.displayName}</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
