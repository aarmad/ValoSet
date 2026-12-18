"use client";

import { useState, useEffect, useCallback, useRef } from 'react';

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
    /** When false, corner radii are flattened to 0 (square UI). Circular avatars stay round. */
    roundedCorners: boolean;
    /** UUIDs of gun buddies the user starred; these float to the top of the buddy picker. */
    favoriteBuddies: string[];
    /** Background style: static radial (default), an animated colour gradient, or an animated topographic layer. */
    backgroundStyle: BackgroundStyle;
};

export type BackgroundStyle = 'static' | 'gradient' | 'topo';

export const DEFAULT_UI_PREFERENCES: UiPreferences = {
    compactPresetAgents: false,
    accentColor: DEFAULT_ACCENT,
    secondaryColor: DEFAULT_SECONDARY,
    roundedCorners: true,
    favoriteBuddies: [],
    backgroundStyle: 'static',
};

/** Theme vars that drive corner rounding; zeroing them squares cards, buttons, inputs & modals. */
const RADIUS_VARS = [
    '--radius',
    '--bs-border-radius',
    '--bs-border-radius-sm',
    '--bs-border-radius-lg',
    '--bs-border-radius-xl',
    '--bs-border-radius-xxl',
];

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

    if (prefs.roundedCorners) {
        // Remove the overrides so the stylesheet's :root radii apply again.
        RADIUS_VARS.forEach((v) => root.style.removeProperty(v));
    } else {
        RADIUS_VARS.forEach((v) => root.style.setProperty(v, '0'));
    }

    // Background style: drives the animated-background CSS in globals.css.
    if (prefs.backgroundStyle && prefs.backgroundStyle !== 'static') {
        root.dataset.bg = prefs.backgroundStyle;
    } else {
        delete root.dataset.bg;
    }
}

export function useUiPreferences() {
    const [prefs, setPrefs] = useState<UiPreferences>(DEFAULT_UI_PREFERENCES);
    // The save effect below runs once on mount with the initial DEFAULT prefs,
    // *before* the load effect has restored the stored values. If it persisted
    // then, those defaults could be flushed to disk (or caught by an app
    // close/kill) and wipe the user's saved prefs — favorite buddies, accent
    // colour… — back to defaults. So we skip that very first save run; from the
    // second commit on (the restored values, or any user change) we persist.
    const skipFirstSave = useRef(true);

    // Load persisted prefs once on mount (runs before the save effect, so the
    // restored values are already in flight when the first save run is skipped).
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

    // Apply to the DOM on every change; persist from the second commit onward so
    // the initial defaults never overwrite stored prefs that haven't loaded yet.
    useEffect(() => {
        applyTheme(prefs);
        if (skipFirstSave.current) {
            skipFirstSave.current = false;
            return;
        }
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

    const toggleBuddyFavorite = useCallback((buddyId: string) => {
        if (!buddyId) return;
        setPrefs((prev) => {
            const favorites = prev.favoriteBuddies.includes(buddyId)
                ? prev.favoriteBuddies.filter((id) => id !== buddyId)
                : [...prev.favoriteBuddies, buddyId];
            return { ...prev, favoriteBuddies: favorites };
        });
    }, []);

    return { preferences: prefs, updatePreferences, resetColors, toggleBuddyFavorite };
}
