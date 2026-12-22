"use client";

import { useRef } from "react";
import PresetBackups from "@/components/PresetBackups";
import type { BackgroundStyle } from "@/hooks/useUiPreferences";
import type { PresetBackup } from "@/lib/types";

const ACCENT_PRESETS = ['#ff4655', '#f5a623', '#a855f7', '#3b82f6', '#22c55e', '#ec4899'];

const BACKGROUND_OPTIONS: { value: BackgroundStyle; label: string }[] = [
    { value: 'static', label: 'Statique' },
    { value: 'gradient', label: 'Dégradé animé' },
    { value: 'topo', label: 'Topographique animé' },
];

type SettingsModalProps = {
    show: boolean;
    onClose: () => void;
    autoSelectAgent?: boolean;
    onAutoSelectAgentChange: (value: boolean) => void;
    compactPresetAgents: boolean;
    onCompactPresetAgentsChange: (value: boolean) => void;
    roundedCorners: boolean;
    onRoundedCornersChange: (value: boolean) => void;
    accentColor: string;
    secondaryColor: string;
    onAccentColorChange: (value: string) => void;
    onSecondaryColorChange: (value: string) => void;
    onResetColors: () => void;
    backgroundStyle: BackgroundStyle;
    onBackgroundStyleChange: (value: BackgroundStyle) => void;
    onExportSets: () => void;
    onImportSets: (file: File) => void;
    setCount: number;
    onRemoveAllBuddies: () => void;
    buddyCount: number;
    onAllRandomFavorite: () => void;
    onRestoreBackup: (backup: PresetBackup) => void;
    isLoading: boolean;
};

export default function SettingsModal({
    show,
    onClose,
    autoSelectAgent,
    onAutoSelectAgentChange,
    compactPresetAgents,
    onCompactPresetAgentsChange,
    roundedCorners,
    onRoundedCornersChange,
    accentColor,
    secondaryColor,
    onAccentColorChange,
    onSecondaryColorChange,
    onResetColors,
    backgroundStyle,
    onBackgroundStyleChange,
    onExportSets,
    onImportSets,
    setCount,
    onRemoveAllBuddies,
    buddyCount,
    onAllRandomFavorite,
    onRestoreBackup,
    isLoading,
}: SettingsModalProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    if (!show) return null;

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) onClose();
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) onImportSets(file);
        e.target.value = '';
    };

    return (
        <div className="modal modal-accent-pulse" style={{ display: 'block', backgroundColor: 'rgba(10,14,17,0.75)', backdropFilter: 'blur(6px)' }} onClick={handleBackdropClick}>
            <div className="modal-dialog modal-dialog-centered">
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title">Settings</h5>
                        <button type="button" className="btn-close" onClick={onClose}></button>
                    </div>
                    <div className="modal-body">
                        <p className="section-label">Behaviour</p>
                        <div className="form-check form-switch mb-2">
                            <input className="form-check-input" type="checkbox" role="switch" id="autoSelectAgentSwitch" checked={autoSelectAgent || false} onChange={(e) => onAutoSelectAgentChange(e.target.checked)} disabled={isLoading} />
                            <label className="form-check-label" htmlFor="autoSelectAgentSwitch">Auto-select agent-specific loadout</label>
                        </div>
                        <div className="form-check form-switch mb-2">
                            <input className="form-check-input" type="checkbox" role="switch" id="compactPresetAgentsSwitch" checked={compactPresetAgents} onChange={(e) => onCompactPresetAgentsChange(e.target.checked)} />
                            <label className="form-check-label" htmlFor="compactPresetAgentsSwitch">Compact preset agents (show +N)</label>
                        </div>
                        <div className="form-check form-switch mb-4">
                            <input className="form-check-input" type="checkbox" role="switch" id="roundedCornersSwitch" checked={roundedCorners} onChange={(e) => onRoundedCornersChange(e.target.checked)} />
                            <label className="form-check-label" htmlFor="roundedCornersSwitch">Rounded corners</label>
                        </div>

                        <div className="mb-2 d-flex justify-content-between align-items-center">
                            <p className="section-label mb-0">Primary accent</p>
                            <button type="button" className="btn btn-outline-secondary btn-sm py-0" onClick={onResetColors}>Reset</button>
                        </div>
                        <div className="d-flex align-items-center gap-2 flex-wrap mb-4">
                            {ACCENT_PRESETS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    aria-label={`Accent ${color}`}
                                    onClick={() => onAccentColorChange(color)}
                                    style={{
                                        width: 26,
                                        height: 26,
                                        borderRadius: 6,
                                        background: color,
                                        border: accentColor.toLowerCase() === color.toLowerCase() ? '2px solid var(--bone)' : '2px solid transparent',
                                        cursor: 'pointer',
                                        padding: 0,
                                    }}
                                />
                            ))}
                            <input
                                type="color"
                                aria-label="Custom accent colour"
                                value={accentColor}
                                onChange={(e) => onAccentColorChange(e.target.value)}
                                style={{ width: 30, height: 30, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                            />
                        </div>

                        <p className="section-label">Secondary accent</p>
                        <div className="d-flex align-items-center gap-2">
                            <input
                                type="color"
                                aria-label="Secondary colour"
                                value={secondaryColor}
                                onChange={(e) => onSecondaryColorChange(e.target.value)}
                                style={{ width: 30, height: 30, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                            />
                            <span className="section-label mb-0" style={{ letterSpacing: '0.04em' }}>Used for confirm / assigned states</span>
                        </div>

                        <p className="section-label mt-4">Background</p>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            {BACKGROUND_OPTIONS.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    className={`btn btn-sm ${backgroundStyle === opt.value ? 'btn-primary' : 'btn-outline-secondary'}`}
                                    onClick={() => onBackgroundStyleChange(opt.value)}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                        <p className="section-label mb-0 mt-2" style={{ letterSpacing: '0.04em', textTransform: 'none' }}>
                            Les fonds animés utilisent ta couleur d&apos;accent.
                        </p>

                        <hr className="my-4" style={{ borderColor: 'var(--line)' }} />

                        <p className="section-label">Random Favorite</p>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={onAllRandomFavorite} disabled={isLoading}>
                                Tout mettre en Random Favorite
                            </button>
                        </div>
                        <p className="section-label mb-0 mt-2" style={{ letterSpacing: '0.04em', textTransform: 'none' }}>
                            Met en Random Favorite toutes les armes qui ont au moins un skin favori (étoilé en jeu).
                            Les armes sans favori sont ignorées. Applique ou sauvegarde pour garder.
                        </p>

                        <hr className="my-4" style={{ borderColor: 'var(--line)' }} />

                        <p className="section-label">Gun buddies</p>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={onRemoveAllBuddies} disabled={isLoading || buddyCount === 0}>
                                Remove all gun buddies
                            </button>
                        </div>
                        <p className="section-label mb-0 mt-2" style={{ letterSpacing: '0.04em', textTransform: 'none' }}>
                            {buddyCount > 0
                                ? `Strips the buddy from ${buddyCount} weapon${buddyCount === 1 ? '' : 's'} in the current loadout. Apply or save to keep it. Star buddies in the picker to pin your favorites to the top.`
                                : 'No gun buddies in the current loadout. Star buddies in the picker to pin your favorites to the top.'}
                        </p>

                        <hr className="my-4" style={{ borderColor: 'var(--line)' }} />

                        <PresetBackups onRestore={onRestoreBackup} disabled={isLoading} />

                        <hr className="my-4" style={{ borderColor: 'var(--line)' }} />

                        <p className="section-label">Sets backup</p>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                            <button type="button" className="btn btn-secondary btn-sm" onClick={onExportSets} disabled={isLoading}>
                                Export sets
                            </button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()} disabled={isLoading}>
                                Import sets
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="application/json,.json"
                                onChange={handleFileChange}
                                style={{ display: 'none' }}
                            />
                        </div>
                        <p className="section-label mb-0 mt-2" style={{ letterSpacing: '0.04em', textTransform: 'none' }}>
                            {setCount > 0
                                ? `${setCount} set${setCount === 1 ? '' : 's'} saved. Export downloads a JSON backup; import merges a backup back in.`
                                : 'Export downloads a JSON backup of your sets; import merges a backup back in.'}
                        </p>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-primary btn-sm" onClick={onClose}>Done</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
