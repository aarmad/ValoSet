// Valorant's native "Random Favorite Skin" sentinel. Writing these UUIDs to a gun
// makes the game show the grey random-favorite icon and randomize among the
// player's favorited skins for that weapon. The same UUIDs apply to every weapon.
export const RANDOM_FAVORITE_SKIN = {
    skinId: "3e3ad47a-4383-73f1-4d92-1693059dae8f",
    skinLevelId: "1b9b82e2-4352-e339-f0f8-7d96d16b48e0",
    chromaId: "093e8873-4d3d-b63d-e98f-d29fc401c8be",
};

/** True when a loadout item represents the native random favorite (flagged or by the
 * sentinel skin — the latter is how it comes back from the live game loadout). */
export function isRandomFavorite(item: { randomFavorite?: boolean; skinId?: string } | null | undefined): boolean {
    return !!item && (!!item.randomFavorite || item.skinId === RANDOM_FAVORITE_SKIN.skinId);
}
