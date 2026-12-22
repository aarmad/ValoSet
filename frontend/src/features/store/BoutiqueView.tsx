"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { useData } from "@/context/DataContext";
import { getStore, getBundle, getWallet, getStoreHistory, type BundleInfo } from "@/services/api";
import { LocalClientError } from "@/lib/errors";
import type { StoreResponse, StoreHistory as History, WalletResponse } from "@/lib/types";
import { useWishlist } from "@/hooks/useWishlist";
import { notify } from "@/hooks/useStoreAlert";
import StoreHistory, { formatDay } from "@/features/store/StoreHistory";
import { IconStar, IconBell } from "@/components/icons";

/** A skin the user can add to their wishlist. */
type WishlistSkin = { uuid: string; name: string; image: string; tierUuid: string };

/** Resolved display info for a store skin-level id. */
type ResolvedSkin = {
    name: string;
    image: string;
    tierUuid: string;
};

function formatCountdown(totalSeconds: number): string {
    if (totalSeconds <= 0) return "—";
    const d = Math.floor(totalSeconds / 86400);
    const h = Math.floor((totalSeconds % 86400) / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    const pad = (n: number) => String(n).padStart(2, "0");
    if (d > 0) return `${d}j ${pad(h)}:${pad(m)}:${pad(s)}`;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function VP({ amount, strike }: { amount: number; strike?: boolean }) {
    return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, textDecoration: strike ? "line-through" : "none", opacity: strike ? 0.55 : 1 }}>
            <span style={{
                fontFamily: "var(--font-pixel)", fontSize: "0.62rem", letterSpacing: "0.06em",
                border: "1px solid var(--line)", borderRadius: 4, padding: "0 4px", color: "var(--ash)",
            }}>VP</span>
            {amount.toLocaleString()}
        </span>
    );
}

export default function BoutiqueView() {
    const { weapons, contentTiers, isClientHealthy } = useData();
    const [store, setStore] = useState<StoreResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);
    const [dailyLeft, setDailyLeft] = useState(0);
    const [nightLeft, setNightLeft] = useState(0);
    const [bundleLeft, setBundleLeft] = useState(0);
    const [bundleInfo, setBundleInfo] = useState<Record<string, BundleInfo>>({});
    const [wallet, setWallet] = useState<WalletResponse | null>(null);
    const [history, setHistory] = useState<History | null>(null);
    const [testResult, setTestResult] = useState<string | null>(null);

    // skinLevelId -> resolved skin (name/image/tier), built from the weapons data.
    const levelMap = useMemo(() => {
        const map = new Map<string, ResolvedSkin>();
        for (const w of weapons) {
            for (const skin of w.skins ?? []) {
                const image = skin.chromas?.[0]?.fullRender || skin.displayIcon || skin.levels?.[0]?.displayIcon || "";
                for (const lvl of skin.levels ?? []) {
                    map.set(lvl.uuid, { name: skin.displayName, image, tierUuid: skin.contentTierUuid });
                }
            }
        }
        return map;
    }, [weapons]);

    const tierMap = useMemo(() => {
        const map = new Map<string, string>();
        for (const t of contentTiers) map.set(t.uuid, t.displayIcon);
        return map;
    }, [contentTiers]);

    const wishlist = useWishlist();
    const [search, setSearch] = useState("");

    // All purchasable skins (those with a content tier), for the wishlist picker.
    const allSkins = useMemo<WishlistSkin[]>(() => {
        const out: WishlistSkin[] = [];
        const seen = new Set<string>();
        for (const w of weapons) {
            for (const skin of w.skins ?? []) {
                if (!skin.contentTierUuid || seen.has(skin.uuid)) continue;
                seen.add(skin.uuid);
                const image = skin.chromas?.[0]?.fullRender || skin.displayIcon || skin.levels?.[0]?.displayIcon || "";
                out.push({ uuid: skin.uuid, name: skin.displayName, image, tierUuid: skin.contentTierUuid });
            }
        }
        out.sort((a, b) => a.name.localeCompare(b.name));
        return out;
    }, [weapons]);

    // uuid -> skin (for resolving wishlisted entries) and skinLevelId -> skin uuid
    // (for matching store offers against the wishlist).
    const skinMap = useMemo(() => {
        const m = new Map<string, WishlistSkin>();
        for (const s of allSkins) m.set(s.uuid, s);
        return m;
    }, [allSkins]);

    const levelToSkin = useMemo(() => {
        const m = new Map<string, string>();
        for (const w of weapons) {
            for (const skin of w.skins ?? []) {
                for (const lvl of skin.levels ?? []) m.set(lvl.uuid, skin.uuid);
            }
        }
        return m;
    }, [weapons]);

    // Skin uuids currently offered (daily, night market and bundles).
    const storeSkinIds = useMemo(() => {
        const set = new Set<string>();
        if (!store) return set;
        for (const o of store.Daily) { const id = levelToSkin.get(o.SkinLevelId); if (id) set.add(id); }
        for (const o of store.NightMarket) { const id = levelToSkin.get(o.SkinLevelId); if (id) set.add(id); }
        for (const b of store.Bundles) for (const level of b.SkinLevelIds ?? []) { const id = levelToSkin.get(level); if (id) set.add(id); }
        return set;
    }, [store, levelToSkin]);

    // skin uuid -> how often it was in the store, and the last day it was.
    const seen = useMemo(() => {
        const map = new Map<string, { count: number; last: string }>();
        for (const r of [...(history?.daily ?? []), ...(history?.nightMarket ?? [])]) {
            for (const o of r.offers) {
                const id = levelToSkin.get(o.skinLevelId);
                if (!id) continue;
                const prev = map.get(id);
                map.set(id, { count: (prev?.count ?? 0) + 1, last: prev && prev.last > r.start ? prev.last : r.start });
            }
        }
        return map;
    }, [history, levelToSkin]);

    // Wishlisted skins that are in the store right now.
    const wishMatches = useMemo(
        () => wishlist.ids.filter((id) => storeSkinIds.has(id)),
        [wishlist.ids, storeSkinIds],
    );

    const searchResults = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return [];
        return allSkins.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8);
    }, [search, allSkins]);

    const load = useCallback(async () => {
        try {
            setErr(null);
            const [data, walletData] = await Promise.all([getStore(), getWallet().catch(() => null)]);
            setStore(data);
            setWallet(walletData);
            setDailyLeft(data.DailyRemainingSeconds);
            setNightLeft(data.NightMarketRemainingSeconds);
            setBundleLeft(data.Bundles[0]?.RemainingSeconds ?? 0);
            setLoading(false);

            // The backend records the rotation while serving it, so this includes today.
            getStoreHistory().then(setHistory).catch(() => { /* the store still shows */ });

            // Resolve bundle names/images (valorant-api) in the background.
            const infos = await Promise.all(data.Bundles.map((b) => getBundle(b.BundleId)));
            const map: Record<string, BundleInfo> = {};
            data.Bundles.forEach((b, i) => { const info = infos[i]; if (info) map[b.BundleId] = info; });
            setBundleInfo(map);
        } catch (e) {
            if (e instanceof LocalClientError) {
                setErr("Lance VALORANT pour voir ta boutique.");
            } else {
                setErr("Impossible de charger la boutique.");
            }
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (isClientHealthy) load();
        else { setLoading(false); setErr("Lance VALORANT pour voir ta boutique."); }
    }, [isClientHealthy, load]);

    // Tick the countdowns down once a second.
    useEffect(() => {
        const id = setInterval(() => {
            setDailyLeft((v) => (v > 0 ? v - 1 : 0));
            setNightLeft((v) => (v > 0 ? v - 1 : 0));
            setBundleLeft((v) => (v > 0 ? v - 1 : 0));
        }, 1000);
        return () => clearInterval(id);
    }, []);

    // When a countdown hits 0 the rotation has rolled over — reload automatically
    // so the new offers appear without restarting the app.
    const refreshing = useRef(false);
    useEffect(() => {
        if (!store || !isClientHealthy || refreshing.current) return;
        const expired =
            dailyLeft <= 0 ||
            (store.Bundles.length > 0 && bundleLeft <= 0) ||
            (store.NightMarket.length > 0 && nightLeft <= 0);
        if (!expired) return;
        refreshing.current = true;
        const t = setTimeout(() => {
            load().finally(() => { refreshing.current = false; });
        }, 3000);
        return () => clearTimeout(t);
    }, [dailyLeft, nightLeft, bundleLeft, store, isClientHealthy, load]);

    const handleTestAlert = async () => {
        const sent = await notify("Alerte wishlist", "Voilà à quoi ressemblera l’alerte quand un skin arrivera en boutique.");
        setTestResult(sent
            ? "Envoyée. Rien vu ? Vérifie que « Ne pas déranger » est coupé dans Windows."
            : "Windows a refusé la notification.");
    };

    const renderCard = (skinLevelId: string, key: string, priceNode: React.ReactNode) => {
        const resolved = levelMap.get(skinLevelId);
        const tierIcon = resolved ? tierMap.get(resolved.tierUuid) : undefined;
        const skinUuid = levelToSkin.get(skinLevelId);
        const wished = skinUuid ? wishlist.has(skinUuid) : false;
        return (
            <div key={key} className="card panel" style={{
                padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: 0,
                border: wished ? "1px solid var(--pulse)" : undefined,
                boxShadow: wished ? "0 0 0 1px var(--pulse) inset" : undefined,
            }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", minHeight: 18 }}>
                    {tierIcon ? <Image src={tierIcon} alt="" width={18} height={18} style={{ opacity: 0.9 }} unoptimized /> : <span />}
                    {skinUuid && (
                        <button
                            type="button"
                            onClick={() => wishlist.toggle(skinUuid)}
                            title={wished ? "Retirer de la wishlist" : "Ajouter à la wishlist"}
                            aria-label={wished ? "Retirer de la wishlist" : "Ajouter à la wishlist"}
                            style={{
                                background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 0,
                                display: "inline-flex", color: wished ? "var(--pulse)" : "var(--ash)",
                            }}
                        >
                            <IconStar size={16} filled={wished} />
                        </button>
                    )}
                </div>
                <div style={{ position: "relative", width: "100%", height: 76, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {resolved?.image
                        ? <Image src={resolved.image} alt={resolved.name} width={220} height={76} style={{ objectFit: "contain", width: "100%", height: "100%" }} unoptimized />
                        : <span style={{ color: "var(--ash)" }}>?</span>}
                </div>
                <div style={{ fontFamily: "var(--font-pixel)", fontSize: "0.72rem", letterSpacing: "0.04em", color: "var(--bone)", minHeight: "2.2em", lineHeight: 1.1 }}>
                    {resolved?.name ?? "Skin inconnu"}
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--bone)" }}>{priceNode}</div>
            </div>
        );
    };

    return (
        <div className="scrollable-col" style={{ height: "100%", width: "100%", flex: 1, overflowY: "auto", paddingRight: 4 }}>
            {wallet && (
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginBottom: "0.75rem" }}>
                    <span style={{
                        display: "inline-flex", alignItems: "center", gap: 6, padding: "0.25rem 0.6rem",
                        border: "1px solid var(--line)", borderRadius: 6, background: "color-mix(in srgb, var(--steel) 55%, transparent)",
                        fontFamily: "var(--font-pixel)", fontSize: "0.72rem", color: "var(--bone)", letterSpacing: "0.04em",
                    }}>
                        <span style={{ fontSize: "0.6rem", color: "var(--ash)", border: "1px solid var(--line)", borderRadius: 3, padding: "0 3px" }}>VP</span>
                        {wallet.ValorantPoints.toLocaleString()}
                    </span>
                    <span style={{
                        display: "inline-flex", alignItems: "center", gap: 6, padding: "0.25rem 0.6rem",
                        border: "1px solid var(--line)", borderRadius: 6, background: "color-mix(in srgb, var(--steel) 55%, transparent)",
                        fontFamily: "var(--font-pixel)", fontSize: "0.72rem", color: "var(--bone)", letterSpacing: "0.04em",
                    }}>
                        <span style={{ fontSize: "0.6rem", color: "var(--ash)", border: "1px solid var(--line)", borderRadius: 3, padding: "0 3px" }}>RAD</span>
                        {wallet.Radianite.toLocaleString()}
                    </span>
                </div>
            )}

            {!store && (
                <div className="panel" style={{ margin: "0 auto 1.5rem", maxWidth: 480, textAlign: "center", color: "var(--ash)" }}>
                    {loading ? "Chargement de la boutique…" : err}
                </div>
            )}

            {store && (<>

            {wishMatches.length > 0 && (
                <div style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "0.6rem 0.9rem", marginBottom: "1.2rem",
                    border: "1px solid var(--pulse)", borderRadius: 8,
                    background: "color-mix(in srgb, var(--pulse) 14%, transparent)",
                }}>
                    <IconBell size={18} style={{ color: "var(--pulse)", flexShrink: 0 }} />
                    <span style={{ color: "var(--bone)", fontSize: "0.9rem" }}>
                        <strong style={{ fontFamily: "var(--font-pixel)", fontSize: "0.8rem" }}>
                            {wishMatches.length} skin{wishMatches.length > 1 ? "s" : ""} de ta wishlist en boutique&nbsp;!
                        </strong>
                        <span style={{ color: "var(--ash)" }}> {wishMatches.map((id) => skinMap.get(id)?.name).filter(Boolean).join(" · ")}</span>
                    </span>
                </div>
            )}

            {store.Bundles.map((b, i) => {
                const info = bundleInfo[b.BundleId];
                return (
                    <div key={`b-${i}`} className="panel" style={{
                        position: "relative", overflow: "hidden", padding: 0, marginBottom: "1.5rem",
                        height: 150, display: "flex", alignItems: "flex-end",
                    }}>
                        {info?.displayIcon && (
                            <Image src={info.displayIcon} alt={info.displayName ?? "Bundle"} fill style={{ objectFit: "cover", opacity: 0.55 }} unoptimized />
                        )}
                        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(5,8,11,0.9) 0%, rgba(5,8,11,0.4) 60%, transparent 100%)" }} />
                        <div style={{ position: "relative", padding: "1rem 1.2rem", zIndex: 1 }}>
                            <div className="section-label" style={{ color: "var(--ash)", marginBottom: 4 }}>Bundle en vedette</div>
                            <div style={{ fontFamily: "var(--font-pixel)", fontSize: "1.1rem", color: "var(--bone)", letterSpacing: "0.04em" }}>
                                {info?.displayName ?? "Bundle"}
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8 }}>
                                {b.DiscountedCost > 0 && b.DiscountedCost !== b.Cost
                                    ? <><VP amount={b.DiscountedCost} /><VP amount={b.Cost} strike /></>
                                    : <VP amount={b.Cost} />}
                                <span style={{ color: "var(--signal)", fontFamily: "var(--font-pixel)", fontSize: "0.68rem" }}>
                                    Fin&nbsp;{formatCountdown(bundleLeft)}
                                </span>
                            </div>
                        </div>
                    </div>
                );
            })}

            <div className="panel-title" style={{ borderBottom: "1px solid var(--line)" }}>
                <span><span className="dot" /> Boutique du jour</span>
                <small style={{ color: "var(--signal)", fontFamily: "var(--font-pixel)", letterSpacing: "0.04em" }}>
                    Renouvellement&nbsp;{formatCountdown(dailyLeft)}
                </small>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem", marginTop: "1rem" }}>
                {store.Daily.map((o, i) => renderCard(o.SkinLevelId, `d-${i}`, <VP amount={o.Cost} />))}
            </div>

            {store.NightMarket.length > 0 && (
                <>
                    <div className="panel-title" style={{ borderBottom: "1px solid var(--line)", marginTop: "2rem" }}>
                        <span><span className="dot" /> Night Market</span>
                        <small style={{ color: "var(--signal)", fontFamily: "var(--font-pixel)", letterSpacing: "0.04em" }}>
                            Fin&nbsp;{formatCountdown(nightLeft)}
                        </small>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem", marginTop: "1rem" }}>
                        {store.NightMarket.map((o, i) => renderCard(o.SkinLevelId, `n-${i}`, (
                            <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                <VP amount={o.DiscountCost} />
                                <VP amount={o.Cost} strike />
                                <span style={{ color: "var(--pulse)", fontFamily: "var(--font-pixel)", fontSize: "0.64rem" }}>-{o.DiscountPercent}%</span>
                            </span>
                        )))}
                    </div>
                </>
            )}

            </>)}

            <div className="panel-title" style={{ borderBottom: "1px solid var(--line)", marginTop: "2rem" }}>
                <span><span className="dot" /> Ma Wishlist</span>
                <small style={{ color: "var(--ash)", fontFamily: "var(--font-pixel)", letterSpacing: "0.04em" }}>
                    {wishlist.ids.length} skin{wishlist.ids.length > 1 ? "s" : ""} surveillé{wishlist.ids.length > 1 ? "s" : ""}
                </small>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: "1rem", color: "var(--ash)", fontSize: "0.8rem" }}>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleTestAlert}>Tester l’alerte</button>
                <span role="status">{testResult ?? "ValoZone et VALORANT doivent être lancés pour recevoir les alertes."}</span>
            </div>

            <div style={{ position: "relative", marginTop: "1rem", maxWidth: 420 }}>
                <input
                    type="text"
                    className="form-control"
                    placeholder="Ajouter un skin à surveiller…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {searchResults.length > 0 && (
                    <div style={{
                        position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10, marginTop: 4,
                        background: "var(--steel)", border: "1px solid var(--line)", borderRadius: 8,
                        maxHeight: 320, overflowY: "auto", boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                    }}>
                        {searchResults.map((s) => {
                            const already = wishlist.has(s.uuid);
                            return (
                                <button
                                    key={s.uuid}
                                    type="button"
                                    onClick={() => { if (!already) wishlist.add(s.uuid); setSearch(""); }}
                                    disabled={already}
                                    style={{
                                        display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left",
                                        padding: "0.45rem 0.6rem", background: "none", border: "none",
                                        borderBottom: "1px solid var(--line)", cursor: already ? "default" : "pointer",
                                        color: already ? "var(--ash)" : "var(--bone)",
                                    }}
                                >
                                    {s.image
                                        ? <Image src={s.image} alt="" width={64} height={26} style={{ objectFit: "contain" }} unoptimized />
                                        : <span style={{ width: 64 }} />}
                                    <span style={{ fontSize: "0.82rem", flex: 1 }}>{s.name}</span>
                                    <span style={{ fontSize: "0.7rem", color: "var(--ash)" }}>{already ? "déjà ajouté" : "+ ajouter"}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {wishlist.ids.length === 0 ? (
                <p style={{ color: "var(--ash)", marginTop: "1rem", fontSize: "0.85rem" }}>
                    Cherche un skin ci-dessus (ou touche l’étoile sur une carte) pour l’ajouter. Tu recevras une notification Windows quand il passe en boutique.
                </p>
            ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "1rem", marginTop: "1rem", marginBottom: "1rem" }}>
                    {wishlist.ids.map((id) => {
                        const s = skinMap.get(id);
                        const inStore = storeSkinIds.has(id);
                        const tierIcon = s ? tierMap.get(s.tierUuid) : undefined;
                        return (
                            <div key={id} className="card panel" style={{
                                padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: 0,
                                border: inStore ? "1px solid var(--pulse)" : undefined,
                                boxShadow: inStore ? "0 0 0 1px var(--pulse) inset" : undefined,
                            }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", minHeight: 18 }}>
                                    {tierIcon ? <Image src={tierIcon} alt="" width={18} height={18} style={{ opacity: 0.9 }} unoptimized /> : <span />}
                                    <button
                                        type="button"
                                        onClick={() => wishlist.remove(id)}
                                        title="Retirer de la wishlist"
                                        aria-label="Retirer de la wishlist"
                                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 0, display: "inline-flex", color: "var(--pulse)" }}
                                    >
                                        <IconStar size={16} filled />
                                    </button>
                                </div>
                                <div style={{ width: "100%", height: 76, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    {s?.image
                                        ? <Image src={s.image} alt={s.name} width={220} height={76} style={{ objectFit: "contain", width: "100%", height: "100%" }} unoptimized />
                                        : <span style={{ color: "var(--ash)" }}>?</span>}
                                </div>
                                <div style={{ fontFamily: "var(--font-pixel)", fontSize: "0.72rem", letterSpacing: "0.04em", color: "var(--bone)", minHeight: "2.2em", lineHeight: 1.1 }}>
                                    {s?.name ?? "Skin inconnu"}
                                </div>
                                {inStore
                                    ? <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "var(--font-pixel)", fontSize: "0.62rem", color: "var(--pulse)", letterSpacing: "0.04em" }}><span className="dot" />EN BOUTIQUE</span>
                                    : <span style={{ fontSize: "0.72rem", color: "var(--ash)" }}>
                                        {seen.has(id)
                                            ? `Vu ${seen.get(id)!.count} fois · ${formatDay(seen.get(id)!.last)}`
                                            : "Pas en boutique"}
                                    </span>}
                            </div>
                        );
                    })}
                </div>
            )}

            <StoreHistory
                history={history}
                resolve={(level) => levelMap.get(level)}
                isWished={(level) => wishlist.has(levelToSkin.get(level) ?? "")}
            />
        </div>
    );
}
