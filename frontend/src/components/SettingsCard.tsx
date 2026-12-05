"use client";

const ACCENT_PRESETS = ['#ff4655', '#f5a623', '#a855f7', '#3b82f6', '#22c55e', '#ec4899'];

type SettingsCardProps = {
    autoSelectAgent?: boolean;
    onAutoSelectAgentChange: (value: boolean) => void;
    compactPresetAgents: boolean;
    onCompactPresetAgentsChange: (value: boolean) => void;
    accentColor: string;
    secondaryColor: string;
    onAccentColorChange: (value: string) => void;
    onSecondaryColorChange: (value: string) => void;
    onResetColors: () => void;
    isLoading: boolean;
};

export default function SettingsCard({
    autoSelectAgent,
    onAutoSelectAgentChange,
    compactPresetAgents,
    onCompactPresetAgentsChange,
    accentColor,
    secondaryColor,
    onAccentColorChange,
    onSecondaryColorChange,
    onResetColors,
    isLoading,
}: SettingsCardProps) {
    return (
        <div className="panel mb-3">
            <div className="panel-title">
                <span>Settings</span>
            </div>
            <div className="form-check form-switch mb-2">
                <input className="form-check-input" type="checkbox" role="switch" id="autoSelectAgentSwitch" checked={autoSelectAgent || false} onChange={(e) => onAutoSelectAgentChange(e.target.checked)} disabled={isLoading} />
                <label className="form-check-label" htmlFor="autoSelectAgentSwitch">Auto-select agent-specific loadout</label>
            </div>
            <div className="form-check form-switch mb-3">
                <input className="form-check-input" type="checkbox" role="switch" id="compactPresetAgentsSwitch" checked={compactPresetAgents} onChange={(e) => onCompactPresetAgentsChange(e.target.checked)} />
                <label className="form-check-label" htmlFor="compactPresetAgentsSwitch">Compact preset agents (show +N)</label>
            </div>

            <div className="mb-2 d-flex justify-content-between align-items-center">
                <label className="form-label mb-0">Accent colour</label>
                <button type="button" className="btn btn-outline-secondary btn-sm py-0" onClick={onResetColors}>Reset</button>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
                {ACCENT_PRESETS.map((color) => (
                    <button
                        key={color}
                        type="button"
                        aria-label={`Accent ${color}`}
                        onClick={() => onAccentColorChange(color)}
                        style={{
                            width: 24,
                            height: 24,
                            borderRadius: 6,
                            background: color,
                            border: accentColor.toLowerCase() === color.toLowerCase() ? '2px solid var(--bone, #fff)' : '2px solid transparent',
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
                    style={{ width: 28, height: 28, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
            </div>

            <label className="form-label d-flex justify-content-between align-items-center">
                <span>Secondary colour</span>
                <input
                    type="color"
                    aria-label="Secondary colour"
                    value={secondaryColor}
                    onChange={(e) => onSecondaryColorChange(e.target.value)}
                    style={{ width: 28, height: 28, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
            </label>
        </div>
    );
}
