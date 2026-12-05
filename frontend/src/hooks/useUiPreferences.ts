"use client";

import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'valovault.uiPrefs';

export const DEFAULT_ACCENT = '#ff4655';
export const DEFAULT_SECONDARY = '#4fe3c1';

export type UiPreferences = {
    /** When true, presets show only the first 2 agents + a "+N" pill. When false, all assigned agents are shown. */
    compactPresetAgents: boolean;
    /** Primary accent colour (maps to the --pulse / --bs-primary theme variables). */
    accentColor: string;
    /** Secondary accent colour (maps to the --signal theme variable). */
    secondaryColor: string;
};

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
    compactPresetAgents: false,
    accentColor: DEFAULT_ACCENT,
    secondaryColor: DEFAULT_SECONDARY,
};

function hexToRgb(hex: string): string | null {
    const cleaned = hex.replace('#', '').trim();
    const full = cleaned.length === 3 ? cleaned.split('').map((c) => c + c).join('') : cleaned;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
}

function applyTheme(prefs: UiPreferences) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--pulse', prefs.accentColor);
    root.style.setProperty('--bs-primary', prefs.accentColor);
    root.style.setProperty('--bs-danger', prefs.accentColor);
    const rgb = hexToRgb(prefs.accentColor);
    if (rgb) root.style.setProperty('--bs-primary-rgb', rgb);
    root.style.setProperty('--signal', prefs.secondaryColor);
}

export function useUiPreferences() {
    const [prefs, setPrefs] = useState<UiPreferences>(DEFAULT_UI_PREFERENCES);

    // Load persisted prefs once on mount.
    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                setPrefs({ ...DEFAULT_UI_PREFERENCES, ...parsed });
            }
        } catch {
            // Ignore malformed storage; fall back to defaults.
        }
    }, []);

    // Apply to the DOM + persist whenever prefs change.
    useEffect(() => {
        applyTheme(prefs);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
        } catch {
            // Storage may be unavailable; theme is still applied in-memory.
        }
    }, [prefs]);

    const updatePreferences = useCallback((patch: Partial<UiPreferences>) => {
        setPrefs((prev) => ({ ...prev, ...patch }));
    }, []);

    const resetColors = useCallback(() => {
        setPrefs((prev) => ({
            ...prev,
            accentColor: DEFAULT_ACCENT,
            secondaryColor: DEFAULT_SECONDARY,
        }));
    }, []);

    return { preferences: prefs, updatePreferences, resetColors };
}
