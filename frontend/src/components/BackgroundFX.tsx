"use client";

import type { BackgroundStyle } from "@/hooks/useUiPreferences";

/**
 * Fixed, behind-everything animated background layer. The visual is driven by the
 * `data-bg` attribute on <html> (set by applyTheme) via globals.css; this just
 * mounts the elements. The topo video (~10MB) is only mounted in topo mode so it
 * never loads for the other styles.
 */
export default function BackgroundFX({ style }: { style: BackgroundStyle }) {
    if (style === "static") return null;
    return (
        <div className="bgfx" aria-hidden="true">
            <div className="bgfx-grad" />
            {style === "topo" && (
                <video className="bgfx-video" src="/bg/topo.mp4" autoPlay muted loop playsInline />
            )}
        </div>
    );
}
