"use client";

import { useCallback, useEffect, useState } from "react";
import { getFavorites, addFavorite, removeFavorite } from "@/services/api";

/**
 * Manages the player's Valorant in-game favorites (chroma UUIDs). These drive the
 * native "Random Favorite" mode — VALORANT randomizes among the favorited skins of
 * a weapon. Favoriting requires VALORANT to be running and the skin to be owned.
 */
export function useFavorites(enabled: boolean) {
    const [ids, setIds] = useState<Set<string>>(new Set());
    const [pending, setPending] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(false);

    const reload = useCallback(async () => {
        if (!enabled) return;
        setLoading(true);
        try {
            const list = await getFavorites();
            setIds(new Set(list));
        } catch {
            // VALORANT not running / transient — leave current state
        } finally {
            setLoading(false);
        }
    }, [enabled]);

    useEffect(() => {
        reload();
    }, [reload]);

    const setPendingFor = (id: string, on: boolean) =>
        setPending((prev) => {
            const next = new Set(prev);
            if (on) next.add(id);
            else next.delete(id);
            return next;
        });

    const add = useCallback(async (id: string) => {
        setPendingFor(id, true);
        // optimistic
        setIds((prev) => new Set(prev).add(id));
        try {
            await addFavorite(id);
        } catch {
            setIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } finally {
            setPendingFor(id, false);
        }
    }, []);

    const remove = useCallback(async (id: string) => {
        setPendingFor(id, true);
        const had = ids.has(id);
        setIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
        });
        try {
            await removeFavorite(id);
        } catch {
            if (had) setIds((prev) => new Set(prev).add(id));
        } finally {
            setPendingFor(id, false);
        }
    }, [ids]);

    const has = useCallback((id: string) => ids.has(id), [ids]);
    const isPending = useCallback((id: string) => pending.has(id), [pending]);

    return { ids, loading, add, remove, has, isPending, reload };
}
