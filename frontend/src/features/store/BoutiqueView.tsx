"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Image from "next/image";
import { useData } from "@/context/DataContext";
import { getStore, getBundle, getWallet, type BundleInfo } from "@/services/api";
import { LocalClientError } from "@/lib/errors";
import type { StoreResponse, WalletResponse } from "@/lib/types";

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

    if (loading) {
        return <div className="panel" style={{ margin: "0 auto", maxWidth: 480, textAlign: "center" }}>Chargement de la boutique…</div>;
    }
    if (err) {
        return <div className="panel" style={{ margin: "0 auto", maxWidth: 480, textAlign: "center", color: "var(--ash)" }}>{err}</div>;
    }
    if (!store) return null;

    const renderCard = (skinLevelId: string, key: string, priceNode: React.ReactNode) => {
        const resolved = levelMap.get(skinLevelId);
        const tierIcon = resolved ? tierMap.get(resolved.tierUuid) : undefined;
        return (
            <div key={key} className="card panel" style={{ padding: "0.9rem", display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", minHeight: 18 }}>
                    {tierIcon ? <Image src={tierIcon} alt="" width={18} height={18} style={{ opacity: 0.9 }} unoptimized /> : <span />}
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
        </div>
    );
}
