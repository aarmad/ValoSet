"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "valozone.wishlist";

/**
 * A persistent list of skin UUIDs the user wants to watch for in the store.
 * Stored in localStorage so it survives restarts.
 */
export function useWishlist() {
    const [ids, setIds] = useState<string[]>([]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) setIds(parsed.filter((x) => typeof x === "string"));
            }
        } catch {
            /* ignore corrupt storage */
        }
    }, []);

    const persist = useCallback((next: string[]) => {
        setIds(next);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
            /* ignore quota / private-mode errors */
        }
    }, []);

    const add = useCallback((id: string) => {
        setIds((prev) => {
            if (prev.includes(id)) return prev;
            const next = [...prev, id];
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
    }, []);

    const remove = useCallback((id: string) => {
        setIds((prev) => {
            const next = prev.filter((x) => x !== id);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
    }, []);

    const toggle = useCallback((id: string) => {
        setIds((prev) => {
            const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
            return next;
        });
    }, []);

    const has = useCallback((id: string) => ids.includes(id), [ids]);

    return { ids, add, remove, toggle, has, persist };
}
