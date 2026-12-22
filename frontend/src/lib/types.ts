export interface Agent {
    uuid: string;
    displayName: string;
    displayIcon: string;
    isBaseContent: boolean;
}

export interface Preset {
    uuid: string;
    parentUuid?: string;
    disabled?: boolean;
    name: string;
    loadout: Record<string, LoadoutItemV1>; // {[weaponId]: LoadoutItem}
    agents?: string[];
}

export function isVariant(p: Preset | undefined | null) {
    return p?.parentUuid ? true : false;
}

export interface FavoriteSkin {
    skinId: string;
    skinLevelId: string;
    chromaId: string;
}

export interface LoadoutItemV1 {
    skinId: string;
    skinLevelId: string;
    chromaId: string;
    charmID?: string;
    charmLevelID?: string;
    // When true, a random entry from `favorites` is picked each time the loadout
    // is applied. skinId/skinLevelId/chromaId hold the first favorite for display.
    randomFavorite?: boolean;
    favorites?: FavoriteSkin[];
}

export interface Weapon {
    uuid: string;
    defaultSkinUuid: string;
    displayName: string;
    displayIcon: string;
    category: string;
    shopData?: { cost: number } | null;
    skins: Skin[];
}

export interface GunBuddy {
    uuid: string;
    displayName: string;
    amount: number;
    levels: GunBuddyLevel[];
}

export interface Skin {
    uuid: string;
    displayName: string;
    displayIcon: string;
    contentTierUuid: string;
    levels: SkinLevel[];
    chromas: Chroma[];
}

export interface SkinLevel {
    uuid: string;
    displayName: string;
    displayIcon: string;
}

export interface GunBuddyLevel {
    uuid: string;
    displayIcon: string;
}

export interface Chroma {
    uuid: string;
    displayName: string;
    displayIcon: string;
    fullRender: string;
    swatch: string;
}

export interface OwnedSkinsResponse {
    LevelIds: string[];
    ChromaIds: string[];
}

export interface OwnedBuddy {
    LevelId: string
    Amount: number
}

export interface OwnedGunBuddiesResponse {
    Buddies: OwnedBuddy[];
}

export interface OwnedAgentsResponse {
    AgentIds: string[];
}

export interface ContentTier {
    uuid: string;
    displayName: string;
    rank: number;
    displayIcon: string;
}

export interface StoreDailyOffer {
    SkinLevelId: string;
    Cost: number;
}

export interface StoreNightMarketOffer {
    SkinLevelId: string;
    Cost: number;
    DiscountCost: number;
    DiscountPercent: number;
}

export interface StoreBundleOffer {
    BundleId: string;
    Cost: number;
    DiscountedCost: number;
    RemainingSeconds: number;
    SkinLevelIds: string[];
}

export interface StoreRotation {
    /** UTC days, as YYYY-MM-DD. */
    start: string;
    end: string;
    offers: { skinLevelId: string; price: number }[];
}

export interface StoreHistory {
    daily: StoreRotation[];
    nightMarket: StoreRotation[];
}

export interface PresetBackup {
    id: string;
    createdAt: string;
    names: string[];
}

export interface WalletResponse {
    ValorantPoints: number;
    Radianite: number;
    KingdomCredits: number;
}

export interface StoreResponse {
    Bundles: StoreBundleOffer[];
    Daily: StoreDailyOffer[];
    DailyRemainingSeconds: number;
    NightMarket: StoreNightMarketOffer[];
    NightMarketRemainingSeconds: number;
}
