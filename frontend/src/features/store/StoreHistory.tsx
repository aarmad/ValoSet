"use client";

import { useState } from "react";
import Image from "next/image";
import type { StoreHistory as History, StoreRotation } from "@/lib/types";

const PAGE_SIZE = 7;

type HistorySkin = { name: string; image: string };

type StoreHistoryProps = {
    history: History | null;
    /** Skin display info for a store skin-level id. */
    resolve: (skinLevelId: string) => HistorySkin | undefined;
    isWished: (skinLevelId: string) => boolean;
};

/** "2026-12-22" -> "mar. 22 décembre 2026" */
export function formatDay(day: string): string {
    return new Date(`${day}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}

export default function StoreHistory({ history, resolve, isWished }: StoreHistoryProps) {
    const [visible, setVisible] = useState(PAGE_SIZE);
    const [query, setQuery] = useState("");

    const all = history
        ? [
            ...history.daily.map((r) => ({ ...r, night: false })),
            ...history.nightMarket.map((r) => ({ ...r, night: true })),
        ].sort((a, b) => b.start.localeCompare(a.start))
        : [];

    const q = query.trim().toLowerCase();
    const matches = (r: StoreRotation) => r.offers.some((o) => resolve(o.skinLevelId)?.name.toLowerCase().includes(q));
    const rotations = q ? all.filter(matches) : all;

    return (
        <section>
            <div className="panel-title" style={{ borderBottom: "1px solid var(--line)", marginTop: "2rem" }}>
                <span><span className="dot" /> Historique</span>
                <small style={{ color: "var(--ash)", fontFamily: "var(--font-pixel)", letterSpacing: "0.04em" }}>
                    {all.length} boutique{all.length > 1 ? "s" : ""} enregistrée{all.length > 1 ? "s" : ""}
                </small>
            </div>

            {all.length === 0 ? (
                <p style={{ color: "var(--ash)", margin: "1rem 0", fontSize: "0.85rem" }}>
                    {history
                        ? "Ta première boutique sera enregistrée dès qu’elle s’affichera."
                        : "L’historique s’affiche quand VALORANT est lancé."}
                </p>
            ) : (
                <>
                    <input
                        type="text"
                        className="form-control"
                        style={{ maxWidth: 420, marginTop: "1rem" }}
                        placeholder="Chercher un skin dans l’historique…"
                        aria-label="Chercher un skin dans l’historique"
                        value={query}
                        onChange={(e) => { setQuery(e.target.value); setVisible(PAGE_SIZE); }}
                    />

                    {rotations.length === 0 && (
                        <p style={{ color: "var(--ash)", margin: "1rem 0", fontSize: "0.85rem" }}>
                            Ce skin n’est pas encore passé dans ta boutique depuis le début de l’historique.
                        </p>
                    )}

                    {rotations.slice(0, visible).map((r) => (
                        <div key={`${r.night ? "n" : "d"}-${r.end}`} style={{ padding: "0.8rem 0", borderBottom: "1px solid var(--line)" }}>
                            <div style={{ color: "var(--ash)", fontSize: "0.78rem", marginBottom: 8 }}>
                                {r.night ? `Night Market · ${formatDay(r.start)} au ${formatDay(r.end)}` : formatDay(r.start)}
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "0.6rem" }}>
                                {r.offers.map((o, i) => {
                                    const skin = resolve(o.skinLevelId);
                                    const highlighted = isWished(o.skinLevelId) || (!!q && !!skin?.name.toLowerCase().includes(q));
                                    return (
                                        <div key={i} style={{
                                            display: "flex", alignItems: "center", gap: 10, minWidth: 0, padding: "0.4rem 0.6rem", borderRadius: 6,
                                            border: `1px solid ${highlighted ? "var(--pulse)" : "var(--line)"}`,
                                        }}>
                                            {skin?.image
                                                ? <Image src={skin.image} alt="" width={64} height={26} style={{ objectFit: "contain", flexShrink: 0 }} unoptimized />
                                                : <span style={{ width: 64, flexShrink: 0 }} />}
                                            <span style={{ minWidth: 0, fontSize: "0.76rem", lineHeight: 1.2 }}>
                                                <span style={{ color: "var(--bone)", display: "block" }}>{skin?.name ?? "Skin inconnu"}</span>
                                                <span style={{ color: "var(--ash)" }}>{o.price.toLocaleString()} VP</span>
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {rotations.length > visible && (
                        <button type="button" className="btn btn-outline-secondary btn-sm mt-3" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                            Voir plus
                        </button>
                    )}
                </>
            )}
        </section>
    );
}
