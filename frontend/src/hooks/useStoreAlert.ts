"use client";

import { useEffect, useRef } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
    isPermissionGranted,
    requestPermission,
    sendNotification,
} from "@tauri-apps/plugin-notification";
import { getStore } from "@/services/api";
import { useWishlist } from "@/hooks/useWishlist";
import type { Weapon } from "@/lib/types";

// Remember which wishlist skins we've already alerted for in the current rotation,
// so re-checks (interval / wishlist edits) don't spam the same notification.
const NOTIFIED_KEY = "valozone.notifiedStoreSkins";
// Re-check the store periodically so a rotation that happens while the app is open
// still updates the badge and fires a notification.
const CHECK_INTERVAL_MS = 10 * 60 * 1000;

function readNotified(): string[] {
    try {
        const raw = localStorage.getItem(NOTIFIED_KEY);
        return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
        return [];
    }
}

function writeNotified(ids: string[]) {
    try {
        localStorage.setItem(NOTIFIED_KEY, JSON.stringify(ids));
    } catch {
        // ignore quota / serialization errors
    }
}

/** Shows a native notification. Returns false when Windows refused it. */
export async function notify(title: string, body: string): Promise<boolean> {
    try {
        const granted = (await isPermissionGranted()) || (await requestPermission()) === "granted";
        if (granted) sendNotification({ title, body });
        return granted;
    } catch {
        return false;
    }
}

async function setTaskbarBadge(on: boolean) {
    try {
        const win = getCurrentWindow();
        if (on) {
            const res = await fetch("/badge.png");
            const bytes = new Uint8Array(await res.arrayBuffer());
            await win.setOverlayIcon(bytes);
        } else {
            await win.setOverlayIcon(undefined);
        }
    } catch {
        // overlay icon is best-effort (Windows-only); ignore failures
    }
}

/**
 * Watches the store (daily, night market, bundles) for skins on the user's wishlist. When one is present it
 * shows a native Windows notification (once per rotation) and puts a badge on the
 * taskbar icon; the badge is cleared when no wishlisted skin is in the store.
 * Requires VALORANT to be running (the store is per-account).
 */
export function useStoreAlert(weapons: Weapon[], isClientHealthy: boolean) {
    const wishlist = useWishlist();
    const idsKey = wishlist.ids.join(",");
    const wishIds = wishlist.ids;

    // Keep the latest wishlist ids reachable inside the interval without
    // re-subscribing the effect on every edit.
    const wishRef = useRef<string[]>(wishIds);
    wishRef.current = wishIds;

    useEffect(() => {
        if (!isClientHealthy || weapons.length === 0) return;
        let cancelled = false;

        // levelId -> skin uuid, and skin uuid -> display name (purchasable skins only).
        const levelToSkin = new Map<string, string>();
        const skinName = new Map<string, string>();
        for (const w of weapons) {
            for (const s of w.skins ?? []) {
                if (!s.contentTierUuid) continue;
                skinName.set(s.uuid, s.displayName);
                for (const l of s.levels ?? []) levelToSkin.set(l.uuid, s.uuid);
            }
        }

        // Look again right after the daily reset, not up to 10 minutes later.
        let timer: ReturnType<typeof setTimeout>;
        const check = async () => {
            const secondsLeft = await checkStore();
            if (cancelled) return;
            const untilReset = secondsLeft ? (secondsLeft + 5) * 1000 : Infinity;
            timer = setTimeout(check, Math.min(CHECK_INTERVAL_MS, untilReset));
        };

        const checkStore = async (): Promise<number | undefined> => {
            let store;
            try {
                store = await getStore();
            } catch {
                return;
            }
            if (cancelled || !store) return;

            const storeSkins = new Set<string>();
            for (const o of store.Daily ?? []) {
                const id = levelToSkin.get(o.SkinLevelId);
                if (id) storeSkins.add(id);
            }
            for (const o of store.NightMarket ?? []) {
                const id = levelToSkin.get(o.SkinLevelId);
                if (id) storeSkins.add(id);
            }

            for (const b of store.Bundles ?? []) {
                for (const level of b.SkinLevelIds ?? []) {
                    const id = levelToSkin.get(level);
                    if (id) storeSkins.add(id);
                }
            }

            const matches = wishRef.current.filter((id) => storeSkins.has(id));
            await setTaskbarBadge(matches.length > 0);

            const notified = readNotified();
            const fresh = matches.filter((id) => !notified.includes(id));
            if (fresh.length > 0) {
                const names = fresh.map((id) => skinName.get(id)).filter(Boolean) as string[];
                const title = fresh.length > 1
                    ? `${fresh.length} skins de ta wishlist en boutique !`
                    : "Un skin de ta wishlist est en boutique !";
                // Not shown: leave it unrecorded so the next check tries again.
                if (!(await notify(title, names.join(", ")))) return store.DailyRemainingSeconds;
            }
            // Store the current matches so a skin that leaves then returns re-notifies.
            writeNotified(matches);
            return store.DailyRemainingSeconds;
        };

        check();
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    // idsKey re-runs the check when the wishlist changes (new skin may already be in store).
    }, [isClientHealthy, weapons, idsKey]);
}
