// Native "Random Favorite Skin" sentinels.
//
// VALORANT has a distinct "Random Favorite Skin" per weapon (21 total). Writing a
// weapon's OWN sentinel skin/level/chroma into the loadout makes the game show the
// grey random icon and pick a random skin among the player's in-game favorites for
// that weapon. Using the wrong weapon's sentinel is rejected by the game, which then
// falls back to the default skin — so the map MUST be keyed by weapon.

export type RandomFavoriteSentinel = {
    skinId: string;
    skinLevelId: string;
    chromaId: string;
};

// Keyed by weapon UUID.
export const RANDOM_FAVORITE_BY_WEAPON: Record<string, RandomFavoriteSentinel> = {
    // Odin
    "63e6c2b6-4a8e-869c-3d4c-e38355226584": { skinId: "9c134f41-4c29-1bd8-682e-178e7f349c9b", skinLevelId: "a89584fb-451d-fcce-0176-3bbaa6764a2e", chromaId: "647f59fb-41ee-ed30-11f1-52b0814af441" },
    // Ares
    "55d8a0f4-4274-ca67-fe2c-06ab45efdf58": { skinId: "acccab4a-4093-8a4a-f1d3-299071d763d3", skinLevelId: "e507b35c-4a86-0663-0259-8da5f286d41c", chromaId: "0a59fa66-4f08-e72d-d818-d083b993e8cf" },
    // Vandal
    "9c82e19d-4575-0200-1a81-3eacf00cf872": { skinId: "9c808029-48f5-ce89-21c5-88bf4228d2ed", skinLevelId: "b5f4ed55-4e7f-f561-b365-5397f9e5890b", chromaId: "f68018d5-44ff-4ccf-3957-75af660abc12" },
    // Warden
    "8db0a1bf-4a50-832a-4566-faaaa6d250ca": { skinId: "167fc37f-42a3-d0e0-912a-ad8dc817820b", skinLevelId: "b35a8550-4f50-264a-8c77-838c7ba713c3", chromaId: "e30ba5a8-4edf-20ca-d0ce-6a995874f19b" },
    // Bulldog
    "ae3de142-4d85-2547-dd26-4e90bed35cf7": { skinId: "7baa9f5a-4ac3-804a-2e47-4da916de0b79", skinLevelId: "fb79c688-4a07-6f3f-7c1a-948b5b399a3f", chromaId: "10afa924-483c-3f29-21a3-f78b88e13c60" },
    // Phantom
    "ee8e8d15-496b-07ac-e5f6-8fae5d4c7b1a": { skinId: "fff73ad4-4d46-a6d9-43f1-51b633845434", skinLevelId: "4728dfee-4879-381c-1db1-89b839cbd3d4", chromaId: "adf1d2cc-482e-a16a-e3c1-608a82b606cc" },
    // Judge
    "ec845bf4-4f79-ddda-a3da-0db3774b2794": { skinId: "68f2e92e-4c94-8104-ed99-03925bbc71e8", skinLevelId: "69dd1d46-422b-ec24-6dc1-fb848d445ef4", chromaId: "f848117b-4cd5-04a1-9f36-648eacebe8ec" },
    // Bucky
    "910be174-449b-c412-ab22-d0873436b21b": { skinId: "ed407bc7-4949-3131-b84f-d6be83b63a15", skinLevelId: "e5c6d130-4226-cdac-8d03-1b97e907b8f9", chromaId: "74d62853-4aa2-8d3b-d7c2-8d8bde69f23c" },
    // Frenzy
    "44d4e95c-4157-0037-81b2-17841bf2e8e3": { skinId: "7b82c605-44bb-aae9-55bf-a4afef323553", skinLevelId: "dbf01b61-4639-696a-d17b-0b85c4e3feec", chromaId: "afc47102-475d-3a5c-f498-c4b98fb203e1" },
    // Classic
    "29a0cfab-485b-f5d5-779a-b59f85e204a8": { skinId: "3e3ad47a-4383-73f1-4d92-1693059dae8f", skinLevelId: "1b9b82e2-4352-e339-f0f8-7d96d16b48e0", chromaId: "093e8873-4d3d-b63d-e98f-d29fc401c8be" },
    // Bandit
    "410b2e0b-4ceb-1321-1727-20858f7f3477": { skinId: "1c9e4c40-4cb7-cbc8-1368-8f9feaa08f65", skinLevelId: "c998beef-4c66-f39c-87af-c1a86074035d", chromaId: "b6bb99ef-4a48-dab2-c409-6c880e8ec2a9" },
    // Ghost
    "1baa85b4-4c70-1284-64bb-6481dfc3bb4e": { skinId: "b4903002-4687-1953-847a-e0b09a2b2726", skinLevelId: "7afbe865-4832-941b-049b-1397bd90d4d8", chromaId: "e17c8364-4630-505a-a2f8-45add0c2c292" },
    // Sheriff
    "e336c6b8-418d-9340-d77f-7a9e4cfe0702": { skinId: "d26ce959-4ed2-7105-8f33-dea48e26de4a", skinLevelId: "94d0ca9c-444b-f762-17a5-908ef1418bc3", chromaId: "c5d3843f-4ae2-f87a-ebc5-3ab638fc6ae0" },
    // Shorty
    "42da8ccc-40d5-affc-beec-15aa47b42eda": { skinId: "075e4cf0-469b-25dc-8d6f-2995fbb093de", skinLevelId: "6afa5e36-4a90-7a2c-30b7-23be5ba2588b", chromaId: "38f0b73a-4c02-26ed-dbd0-409a2f8e33ce" },
    // Operator
    "a03b24d3-4319-996d-0f8c-94bbfba1dfc7": { skinId: "acdd29aa-44b5-0d78-dc54-8f92ed555559", skinLevelId: "d0ef50dc-4a62-1ac1-a276-1f8d1b47a7b0", chromaId: "1f0c942c-4be3-d4f3-0183-f7b26ccdcbb8" },
    // Guardian
    "4ade7faa-4cf1-8376-95ef-39884480959b": { skinId: "874025d8-4293-a38a-96ac-3d94954fb4b7", skinLevelId: "76587a8a-4622-2e70-aafd-ea960b06a98d", chromaId: "1738abbc-4dbe-1a42-a15b-eda6249f35be" },
    // Outlaw
    "5f0aaf7a-4289-3998-d5ff-eb9a5cf7ef5c": { skinId: "bd9c41dd-42b1-8555-78c1-81a36016bc03", skinLevelId: "d45b04d5-44d9-2671-2070-11b8efae759c", chromaId: "031401e8-4907-de2c-5097-b88eb90ad540" },
    // Marshal
    "c4883e50-4494-202c-3ec3-6b8a9284f00b": { skinId: "457fe5d2-40c8-4490-6834-53a74e709f4a", skinLevelId: "04b64c56-4a51-88d1-419e-9c91fcdff626", chromaId: "bd2a03a0-4690-eacc-b68c-9c87e378294d" },
    // Spectre
    "462080d1-4035-2937-7c09-27aa2a5c27a7": { skinId: "c79318a6-4ffd-a99f-f452-77947640f688", skinLevelId: "3f14aff8-480e-335a-974f-2ba1817de303", chromaId: "055e903f-42b7-3d08-dc2f-bc9ed2d9b719" },
    // Stinger
    "f7e1b454-4ad4-1063-ec0a-159e56b58941": { skinId: "d25dfdc4-4fce-e121-88ef-66b5dadeee09", skinLevelId: "caea8844-4603-951f-c458-25a04a778bf8", chromaId: "4bb225a9-4a78-a9d2-8a9f-07a965bc8867" },
    // Melee
    "2f59173c-4bed-b6c3-2191-dea9b58be9c7": { skinId: "b5f42a00-425a-6fdf-61af-bb9a564c3d79", skinLevelId: "059c9307-4d19-00f3-c0e5-49b8bc66bd40", chromaId: "d1d33fe3-444e-3391-cd3f-92ae4c15c3cd" },
};

// Fast lookup of every sentinel skinId — lets us recognise a random favorite coming
// back from the live game loadout, where our own `randomFavorite` flag is absent.
const SENTINEL_SKIN_IDS = new Set(Object.values(RANDOM_FAVORITE_BY_WEAPON).map(s => s.skinId));

export function getRandomFavoriteSentinel(weaponId: string): RandomFavoriteSentinel | undefined {
    return RANDOM_FAVORITE_BY_WEAPON[weaponId];
}

/** True when a loadout item represents the native random favorite (flagged, or carrying
 * any weapon's sentinel skin — the latter is how it comes back from the live loadout). */
export function isRandomFavorite(item: { randomFavorite?: boolean; skinId?: string } | null | undefined): boolean {
    return !!item && (!!item.randomFavorite || (!!item.skinId && SENTINEL_SKIN_IDS.has(item.skinId)));
}

// Back-compat: the Classic sentinel, kept so older imports still resolve.
export const RANDOM_FAVORITE_SKIN = RANDOM_FAVORITE_BY_WEAPON["29a0cfab-485b-f5d5-779a-b59f85e204a8"];
