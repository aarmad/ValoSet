import Image from 'next/image';
import { useData } from '@/context/DataContext';
import { LoadoutItemV1, Weapon } from '@/lib/types';
import { IconLink, IconReset, IconShuffle } from '@/components/icons';
import { isRandomFavorite } from '@/lib/randomFavorite';


type WeaponCardProps = {
    weapon: Weapon;
    onClick: () => void;
    onEditClick: () => void;
    onBuddyEditClick: () => void;
    onHandleResetSkinClick: () => void;
    ownedLevelIDs: string[];
    ownedChromaIDs: string[];
    selectedItem: LoadoutItemV1;
    parentItem: LoadoutItemV1 | undefined;
};

export default function WeaponCard({ weapon, onClick, onEditClick, onBuddyEditClick, onHandleResetSkinClick, ownedLevelIDs, ownedChromaIDs, selectedItem, parentItem }: WeaponCardProps) {
    let item: LoadoutItemV1;
    if (selectedItem) {
        item = selectedItem;
    } else {
        item = parentItem!;
    }

    if (!item) {
        const defaultSkin = weapon.skins.find(w => w.uuid === weapon.defaultSkinUuid)!;
        item = {skinId: defaultSkin.uuid, chromaId: defaultSkin.chromas[0].uuid, skinLevelId: defaultSkin.levels[0].uuid}
    }

    const { ownedBuddies } = useData();

    // Native "Random Favorite": flagged in our presets, or detected by the sentinel
    // skin when read back from the live game loadout (which has no flag). The
    // sentinel only lives under one weapon in the API — so never resolve it here.
    const isRandom = isRandomFavorite(item);

    const skin = weapon.skins.find(w => w.uuid === item.skinId);
    const isDefaultSkin = !isRandom && skin?.uuid === weapon.defaultSkinUuid;
    const ownedLevels = skin ? skin.levels.filter(level => ownedLevelIDs.includes(level.uuid)) : [];
    const ownedChromas = skin ? skin.chromas.filter(chroma => ownedChromaIDs.includes(chroma.uuid)) : [];
    const canEdit = isRandom || (!isDefaultSkin && !(ownedLevels.length === 1 && ownedChromas.length === 0));

    const chroma = skin?.chromas.find(c => c.uuid === item.chromaId);
    const level = skin?.levels.find(l => l.uuid === item.skinLevelId);

    let displayIcon = chroma?.fullRender || skin?.displayIcon || '';
    let displayName = chroma?.displayName || level?.displayName || skin?.displayName || '';
    if (chroma && skin && skin.chromas.indexOf(chroma) === 0) {
        displayName = level?.displayName || skin.displayName;
    }

    if (isRandom) {
        // Show THIS weapon's own silhouette (not the sentinel skin's render, which
        // is the Classic's). The plain weapon render is the default skin's base
        // chroma fullRender — the standard skin's displayIcon is null. Dice = random.
        const def = weapon.skins.find(s => s.uuid === weapon.defaultSkinUuid) ?? weapon.skins[0];
        displayIcon = def?.chromas?.[0]?.fullRender || def?.displayIcon || weapon.displayIcon || displayIcon;
        displayName = 'Random Favorite';
    }

    const buddy = ownedBuddies.find(b => b.levels[0].uuid === item.charmLevelID);

    const handleEditClick = (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent card's onClick from firing
        onEditClick();
    };

    const handleBuddyEditClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onBuddyEditClick();
    };

    const handleResetSkinClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onHandleResetSkinClick();
    }

    return (
        <div
            className="card weapon-card card-hover"
            onClick={onClick}
            style={{
                cursor: 'pointer',
                opacity: selectedItem ? 1 : 0.55,
                borderColor: selectedItem ? 'var(--pulse)' : undefined,
            }}
            title={displayName}>
            <div className="card-body d-flex flex-column justify-content-center align-items-center p-2 position-relative">
                {weapon.category !== 'EEquippableCategory::Melee' && (
                    <button
                        className="btn d-flex justify-content-center align-items-center p-0"
                        style={{ position: 'absolute', bottom: '0.25rem', left: '0.25rem', zIndex: 1, width: '22px', height: '22px', border: '1px solid var(--bs-border-color)', borderRadius: '0.25rem', fontSize: '0.7rem' }}
                        onClick={handleBuddyEditClick}
                        title="Select Buddy">
                        {buddy ? (
                            <Image src={buddy.levels[0].displayIcon} alt={buddy.displayName} width={20} height={20} style={{ objectFit: 'contain' }} unoptimized />
                        ) : (
                            <IconLink size={13} />
                        )}
                    </button>
                )}
                {selectedItem && parentItem && 
                    <button
                        className="btn d-flex justify-content-center align-items-center"
                        style={{ position: 'absolute', top: '0.25rem', right: '0.25rem', zIndex: 1, width: '32px', height: '32px', border: '1px solid var(--bs-border-color)', borderRadius: '0.25rem' }}
                        onClick={handleResetSkinClick}
                        title="Reset">
                        <IconReset size={14} />
                    </button>
                }
                {isRandom && (
                    <span
                        className="position-absolute d-inline-flex align-items-center justify-content-center"
                        style={{ top: 0, left: 0, right: 0, bottom: 0, zIndex: 1, color: '#fff', pointerEvents: 'none' }}
                        title="Random favorite — VALORANT tire au sort parmi tes skins étoilés">
                        <IconShuffle size={38} />
                    </span>
                )}
                <Image
                    src={displayIcon}
                    alt={displayName}
                    className="weapon-card-img"
                    width={320}
                    height={90}
                    style={{ objectFit: 'contain', filter: isRandom ? 'grayscale(1) brightness(0.4)' : undefined }}
                    unoptimized
                />
            </div>
            <div className="card-footer d-flex justify-content-between align-items-center p-1" style={{ gap: '0.5rem' }}>
                <small className="text-muted text-truncate" style={{ minWidth: 0 }}>{displayName}</small>
                {canEdit && (
                    <button className="btn btn-sm btn-secondary py-0" onClick={handleEditClick}>
                        Edit
                    </button>
                )}
            </div>
        </div>
    );
}
