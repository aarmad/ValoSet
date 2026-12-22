"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "valozone.wishlist";
const EMPTY: string[] = [];

// One list shared by every component: the store alert must see a skin the
// Boutique has just added, without waiting for a restart.
let current: string[] | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): string[] {
    if (current === null) {
        current = EMPTY;
        try {
            const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
            if (Array.isArray(parsed)) current = parsed.filter((x) => typeof x === "string");
        } catch {
            /* ignore corrupt storage */
        }
    }
    return current;
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

function update(next: string[]) {
    current = next;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
        /* ignore quota / private-mode errors */
    }
    listeners.forEach((l) => l());
}

function add(id: string) {
    const ids = getSnapshot();
    if (!ids.includes(id)) update([...ids, id]);
}

function remove(id: string) {
    update(getSnapshot().filter((x) => x !== id));
}

function toggle(id: string) {
    if (getSnapshot().includes(id)) remove(id);
    else add(id);
}

/**
 * A persistent list of skin UUIDs the user wants to watch for in the store.
 * Stored in localStorage so it survives restarts.
 */
export function useWishlist() {
    const ids = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
    const has = useCallback((id: string) => ids.includes(id), [ids]);
    return { ids, add, remove, toggle, has };
}
