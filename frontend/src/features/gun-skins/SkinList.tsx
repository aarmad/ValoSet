import Image from 'next/image';
import { useState, useMemo } from 'react';
import { Weapon, Skin } from '@/lib/types';
import { useData } from '@/context/DataContext';
import { useFavorites } from '@/hooks/useFavorites';
import { IconShuffle, IconStar } from '@/components/icons';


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
    const { contentTiers } = useData();

    // In-game favorites (chroma UUIDs) — loaded whenever the picker is open so the
    // stars reflect the real game state and drive the native random favorite.
    const favorites = useFavorites(show);

    const tierRankMap = useMemo(() => {
        return contentTiers.reduce((acc, tier) => {
            acc[tier.uuid] = tier.rank;
            return acc;
        }, {} as Record<string, number>);
    }, [contentTiers]);

    // O(1) ownership lookups (the owned arrays can hold hundreds of ids).
    const ownedLevelSet = useMemo(() => new Set(ownedLevelIDs), [ownedLevelIDs]);
    const ownedChromaSet = useMemo(() => new Set(ownedChromaIDs), [ownedChromaIDs]);

    const ownedSkins = useMemo(() => {
        const skins = weapon.skins
            .filter(skin => {
                const hasOwnedLevel = skin.levels.some(level => ownedLevelSet.has(level.uuid));
                const hasOwnedChroma = skin.chromas.some(chroma => ownedChromaSet.has(chroma.uuid));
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
    }, [weapon.skins, ownedLevelSet, ownedChromaSet, tierRankMap]);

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

    const applyRandomFavorite = () => {
        onRandomFavoriteSelect();
        handleClose();
    };

    return (
        <div className="modal" style={{ display: 'block', backgroundColor: 'rgba(10,14,17,0.75)', backdropFilter: 'blur(6px)' }} onClick={handleBackdropClick}>
            <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">Skins — {weapon.displayName}</h5>
                        <button type="button" className="btn-close" onClick={handleClose}></button>
                    </div>
                    <div className="modal-body">
                        {ownedSkins.length === 0 ? (
                            <p>You don&apos;t own any skins for this weapon.</p>
                        ) : (
                            <>
                                <input
                                    type="text"
                                    className="form-control mb-2"
                                    placeholder="Rechercher un skin…"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />

                                {/* Random Favorite: one clear panel. Star skins, then activate. */}
                                <div
                                    className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 p-2"
                                    style={{ border: '1px solid var(--bs-border-color)', borderRadius: 8, background: 'rgba(255,255,255,0.03)' }}
                                >
                                    <small className="text-muted" style={{ maxWidth: 420 }}>
                                        <span className="d-inline-flex align-items-center gap-1">
                                            <IconStar size={12} filled /> Étoile plusieurs skins
                                        </span>
                                        {' '}puis active le <b>Random Favorite</b> : VALORANT en tire un au hasard chaque partie.
                                        {favorites.loading ? ' (chargement…)' : ` · ${favedCount} étoilé${favedCount > 1 ? 's' : ''}`}
                                    </small>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1 flex-shrink-0"
                                        onClick={applyRandomFavorite}
                                        disabled={favedCount === 0}
                                        title={favedCount === 0 ? 'Étoile au moins un skin d’abord' : 'Activer le Random Favorite pour cette arme'}
                                    >
                                        <IconShuffle size={14} /> Activer le Random Favorite
                                    </button>
                                </div>

                                <div style={{ maxHeight: '58vh', overflowY: 'auto', overflowX: 'hidden', padding: '0.5rem' }}>
                                    {filteredSkins.length === 0 ? (
                                        <p>No skins found matching your search.</p>
                                    ) : (
                                        <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">
                                            {filteredSkins.map((skin) => {
                                                const faved = isSkinFaved(skin);
                                                const busy = skin.chromas.some(c => favorites.isPending(c.uuid));
                                                return (
                                                    <div key={skin.uuid} className="col">
                                                        <div
                                                            className="card h-100 card-hover position-relative"
                                                            style={faved ? { borderColor: 'var(--pulse)', borderWidth: 2 } : undefined}
                                                        >
                                                            {/* Star = favorite toggle (independent of selecting the skin) */}
                                                            <button
                                                                type="button"
                                                                onClick={(e) => { e.stopPropagation(); if (!busy) toggleSkinFavorite(skin); }}
                                                                title={faved ? 'Retirer des favoris' : 'Ajouter aux favoris (pour le Random Favorite)'}
                                                                aria-label={faved ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                                                                className="position-absolute d-inline-flex align-items-center justify-content-center rounded-circle"
                                                                style={{
                                                                    top: 6, right: 6, zIndex: 2, width: 28, height: 28, cursor: 'pointer',
                                                                    background: faved ? 'var(--pulse)' : 'rgba(0,0,0,0.6)',
                                                                    border: '1px solid rgba(255,255,255,0.45)',
                                                                    color: '#fff', opacity: busy ? 0.5 : 1,
                                                                }}
                                                            >
                                                                <IconStar size={15} filled={faved} />
                                                            </button>
                                                            {/* Card body = select this exact skin */}
                                                            <div onClick={() => onSkinSelect(skin)} style={{ cursor: 'pointer' }}>
                                                                <Image src={skin.chromas[0].fullRender || skin.displayIcon} alt={skin.displayName} className="card-img-top" width={100} height={100} style={{ objectFit: 'contain' }} />
                                                                <div className="card-body p-2">
                                                                    <p className="card-text text-center small mb-0">{skin.displayName}</p>
                                                                </div>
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
