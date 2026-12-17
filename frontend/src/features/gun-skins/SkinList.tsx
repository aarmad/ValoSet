import Image from 'next/image';
import { useState, useMemo, useEffect } from 'react';
import { Weapon, Skin, FavoriteSkin } from '@/lib/types';
import { useData } from '@/context/DataContext';
import { IconDice } from '@/components/icons';


type SkinListProps = {
    weapon: Weapon;
    ownedLevelIDs: string[];
    ownedChromaIDs: string[];
    onSkinSelect: (skin: Skin) => void;
    onRandomFavoriteSelect: (favorites: FavoriteSkin[]) => void;
    initialFavorites?: FavoriteSkin[];
    show: boolean;
    onClose: () => void;
};

export default function SkinList({ weapon, ownedLevelIDs, ownedChromaIDs, onSkinSelect, onRandomFavoriteSelect, initialFavorites, show, onClose }: SkinListProps) {
    const [searchTerm, setSearchTerm] = useState('');
    const [randomMode, setRandomMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const { contentTiers } = useData();

    // When the modal is (re)opened, seed random mode from any existing favorites.
    useEffect(() => {
        if (show) {
            const favs = initialFavorites ?? [];
            setRandomMode(favs.length > 0);
            setSelectedIds(new Set(favs.map(f => f.skinId)));
        }
    }, [show, initialFavorites]);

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

    // Build the random pool from a SINGLE skin: one entry per owned colour
    // variant (chroma). resolveItem then picks one of these at random each
    // time the loadout is applied (every round / buy).
    const buildVariantFavorites = (skin: Skin): FavoriteSkin[] => {
        const ownedLevels = skin.levels.filter(l => ownedLevelIDs.includes(l.uuid));
        const levelId = (ownedLevels.length ? ownedLevels[ownedLevels.length - 1] : skin.levels[0]).uuid;
        // The base chroma (index 0) comes with the skin; add any other owned chromas.
        const owned = skin.chromas.filter((c, i) => i === 0 || ownedChromaIDs.includes(c.uuid));
        const chromas = owned.length ? owned : [skin.chromas[0]];
        return chromas.map(c => ({ skinId: skin.uuid, skinLevelId: levelId, chromaId: c.uuid }));
    };

    const ownedVariantCount = (skin: Skin): number =>
        Math.max(1, skin.chromas.filter((c, i) => i === 0 || ownedChromaIDs.includes(c.uuid)).length);

    const handleCardClick = (skin: Skin) => {
        if (randomMode) {
            const favorites = buildVariantFavorites(skin);
            if (favorites.length > 0) {
                onRandomFavoriteSelect(favorites);
                setSearchTerm("");
            }
        } else {
            onSkinSelect(skin);
        }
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
                                        title="Pick a skin; one of its colour variants is chosen at random each round."
                                    >
                                        <IconDice size={13} /> Random Favorite
                                    </button>
                                </div>
                                {randomMode && (
                                    <div className="mb-3">
                                        <small className="text-muted">
                                            Click a skin — each round picks one of its colour variants at random.
                                        </small>
                                    </div>
                                )}
                                <div style={{ maxHeight: '60vh', overflowY: 'auto', overflowX: 'hidden', padding: '1rem' }}>
                                    {filteredSkins.length === 0 ? (
                                        <p>No skins found matching your search.</p>
                                    ) : (
                                        <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-3">
                                            {filteredSkins.map((skin) => {
                                                const isSelected = randomMode && selectedIds.has(skin.uuid);
                                                return (
                                                    <div key={skin.uuid} className="col" onClick={() => handleCardClick(skin)}>
                                                        <div
                                                            className="card h-100 card-hover position-relative"
                                                            style={isSelected ? { borderColor: 'var(--pulse)', borderWidth: 2 } : undefined}
                                                        >
                                                            {randomMode && (
                                                                <span
                                                                    className="position-absolute top-0 end-0 m-1 px-2 rounded-pill d-inline-flex align-items-center gap-1"
                                                                    style={{
                                                                        height: 20, zIndex: 1,
                                                                        background: isSelected ? 'var(--pulse)' : 'rgba(0,0,0,0.6)',
                                                                        color: '#fff', fontSize: '0.68rem', fontWeight: 700,
                                                                        border: '1px solid rgba(255,255,255,0.4)',
                                                                    }}
                                                                    title={`${ownedVariantCount(skin)} variante(s)`}
                                                                >
                                                                    <IconDice size={11} />{ownedVariantCount(skin)}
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
