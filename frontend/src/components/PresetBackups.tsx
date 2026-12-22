"use client";

import { useEffect, useState } from "react";
import { getPresetBackups } from "@/services/api";
import type { PresetBackup } from "@/lib/types";

type PresetBackupsProps = {
    onRestore: (backup: PresetBackup) => void;
    disabled: boolean;
};

/** Automatic versions of the presets file, each with a button to bring it back. */
export default function PresetBackups({ onRestore, disabled }: PresetBackupsProps) {
    const [backups, setBackups] = useState<PresetBackup[] | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (disabled) return;
        let cancelled = false;
        getPresetBackups()
            .then((list) => { if (!cancelled) { setBackups(list); setFailed(false); } })
            .catch(() => { if (!cancelled) setFailed(true); });
        return () => { cancelled = true; };
    }, [disabled]);

    let status: string | null = null;
    if (disabled) status = "Lance VALORANT pour voir tes sauvegardes.";
    else if (failed) status = "Impossible de lire les sauvegardes.";
    else if (!backups) status = "Chargement…";
    else if (backups.length === 0) status = "Aucune sauvegarde pour l’instant. La première sera créée à ta prochaine modification.";

    return (
        <>
            <p className="section-label">Sauvegardes automatiques</p>
            {status ? (
                <p style={{ color: "var(--ash)", fontSize: "0.82rem", margin: 0 }}>{status}</p>
            ) : (
                <div style={{ maxHeight: 220, overflowY: "auto", border: "1px solid var(--line)", borderRadius: 6 }}>
                    {backups!.map((b) => (
                        <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "0.5rem 0.7rem", borderBottom: "1px solid var(--line)" }}>
                            <div style={{ flex: 1, minWidth: 0, fontSize: "0.8rem" }}>
                                <div style={{ color: "var(--bone)" }}>
                                    {new Date(b.createdAt).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}
                                    {" · "}{b.names.length} preset{b.names.length > 1 ? "s" : ""}
                                </div>
                                <div className="text-truncate" style={{ color: "var(--ash)" }} title={b.names.join(", ")}>{b.names.join(", ")}</div>
                            </div>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRestore(b)}>Restaurer</button>
                        </div>
                    ))}
                </div>
            )}
            <p className="section-label mb-0 mt-2" style={{ letterSpacing: "0.04em", textTransform: "none" }}>
                Une copie est gardée avant chaque modification. Restaurer remplace tes presets actuels, qui sont
                eux-mêmes sauvegardés : tu peux toujours revenir en arrière.
            </p>
        </>
    );
}
