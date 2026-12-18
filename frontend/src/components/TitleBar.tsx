"use client";

import { useEffect, useState, useCallback } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { IconGear, IconSidebar } from "@/components/icons";
import styles from "./TitleBar.module.css";

function MinimizeIcon() {
    return (
        <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <line x1="1.5" y1="5" x2="8.5" y2="5" stroke="currentColor" strokeWidth="1" />
        </svg>
    );
}

function MaximizeIcon() {
    return (
        <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <rect x="1.5" y="1.5" width="7" height="7" stroke="currentColor" strokeWidth="1" />
        </svg>
    );
}

function RestoreIcon() {
    return (
        <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <rect x="1.5" y="3" width="5.5" height="5.5" stroke="currentColor" strokeWidth="1" />
            <path d="M3.5 3V1.5H9V7H7.5" stroke="currentColor" strokeWidth="1" fill="none" />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <line x1="1.5" y1="1.5" x2="8.5" y2="8.5" stroke="currentColor" strokeWidth="1" />
            <line x1="8.5" y1="1.5" x2="1.5" y2="8.5" stroke="currentColor" strokeWidth="1" />
        </svg>
    );
}

function FullscreenIcon() {
    return (
        <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <path d="M1 3.5V1h2.5M6.5 1H9v2.5M9 6.5V9H6.5M3.5 9H1V6.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        </svg>
    );
}

function ExitFullscreenIcon() {
    return (
        <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
            <path d="M3.5 1v2.5H1M9 3.5H6.5V1M6.5 9V6.5H9M1 6.5h2.5V9" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
        </svg>
    );
}

export type AppView = "loadout" | "aim" | "store";

type TitleBarProps = {
    onOpenSettings?: () => void;
    onTogglePanels?: () => void;
    panelsOpen?: boolean;
    view?: AppView;
    onViewChange?: (view: AppView) => void;
};

export default function TitleBar({ onOpenSettings, onTogglePanels, panelsOpen, view, onViewChange }: TitleBarProps) {
    const [isMaximized, setIsMaximized] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        const win = getCurrentWindow();
        let unlisten: (() => void) | undefined;

        win.isMaximized().then(setIsMaximized);
        win.isFullscreen().then(setIsFullscreen);
        win.onResized(() => {
            win.isMaximized().then(setIsMaximized);
            win.isFullscreen().then(setIsFullscreen);
        }).then((fn) => {
            unlisten = fn;
        });

        return () => unlisten?.();
    }, []);

    const toggleFullscreen = useCallback(async () => {
        const win = getCurrentWindow();
        const next = !(await win.isFullscreen());
        await win.setFullscreen(next);
        setIsFullscreen(next);
    }, []);

    // Press F to toggle fullscreen, Escape to leave it — but never while typing
    // in a field (search box, text input, etc.).
    useEffect(() => {
        const isTyping = (el: EventTarget | null) => {
            const node = el as HTMLElement | null;
            if (!node) return false;
            const tag = node.tagName;
            return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || node.isContentEditable;
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
            if ((e.key === "f" || e.key === "F") && !isTyping(e.target)) {
                e.preventDefault();
                toggleFullscreen();
            } else if (e.key === "Escape") {
                getCurrentWindow().isFullscreen().then((fs) => {
                    if (fs) { getCurrentWindow().setFullscreen(false); setIsFullscreen(false); }
                });
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [toggleFullscreen]);

    // ViseAim runs in an iframe; keystrokes there don't reach this window, so it
    // forwards fullscreen intents as messages.
    useEffect(() => {
        const onMessage = (e: MessageEvent) => {
            const d = e.data;
            if (!d || typeof d !== "object" || d.type !== "valozone-fullscreen") return;
            if (d.action === "exit") {
                getCurrentWindow().isFullscreen().then((fs) => {
                    if (fs) { getCurrentWindow().setFullscreen(false); setIsFullscreen(false); }
                });
            } else {
                toggleFullscreen();
            }
        };
        window.addEventListener("message", onMessage);
        return () => window.removeEventListener("message", onMessage);
    }, [toggleFullscreen]);

    const handleMinimize = useCallback(() => {
        getCurrentWindow().minimize();
    }, []);

    const handleToggleMaximize = useCallback(() => {
        getCurrentWindow().toggleMaximize();
    }, []);

    const handleClose = useCallback(() => {
        getCurrentWindow().close();
    }, []);

    return (
        <div className={styles.bar} data-tauri-drag-region>
            <div className={styles.brand} data-tauri-drag-region>
                {/* Just the burst glyph, filled with the accent colour — no dark tile
                    around it. A luminance mask keeps the white burst (high luminance) and
                    drops the dark tile (low luminance → transparent); the kept shape is
                    painted with the accent (--pulse, updated live by applyTheme). */}
                <span
                    role="img"
                    aria-label="ValoZone"
                    title="ValoZone"
                    style={{
                        display: 'inline-block',
                        width: 18,
                        height: 18,
                        marginRight: 8,
                        backgroundColor: 'var(--pulse, #ff4655)',
                        WebkitMaskImage: 'url(/logo.png)',
                        maskImage: 'url(/logo.png)',
                        WebkitMaskSize: 'contain',
                        maskSize: 'contain',
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                        maskMode: 'luminance',
                    }}
                />
                <span className={styles.word}>ValoZone</span>
            </div>

            {onViewChange && (
                <nav className={styles.tabs}>
                    <button
                        type="button"
                        className={`${styles.tab}${view === "loadout" ? ` ${styles.tabActive}` : ""}`}
                        onClick={() => onViewChange("loadout")}
                        aria-pressed={view === "loadout"}
                    >
                        Loadout
                    </button>
                    <button
                        type="button"
                        className={`${styles.tab}${view === "aim" ? ` ${styles.tabActive}` : ""}`}
                        onClick={() => onViewChange("aim")}
                        aria-pressed={view === "aim"}
                        title="Entraînement de visée"
                    >
                        Aim
                    </button>
                    <button
                        type="button"
                        className={`${styles.tab}${view === "store" ? ` ${styles.tabActive}` : ""}`}
                        onClick={() => onViewChange("store")}
                        aria-pressed={view === "store"}
                        title="Boutique du jour"
                    >
                        Boutique
                    </button>
                </nav>
            )}

            <div className={styles.spacer} data-tauri-drag-region />

            <div className={styles.controls}>
                {onTogglePanels && (
                    <button
                        type="button"
                        className={`${styles.winBtn}${panelsOpen ? ` ${styles.active}` : ""}`}
                        onClick={onTogglePanels}
                        aria-label="Toggle presets panel"
                        aria-pressed={panelsOpen}
                        title={panelsOpen ? "Masquer les presets" : "Afficher les presets"}
                    >
                        <IconSidebar size={15} style={{ width: 15, height: 15 }} />
                    </button>
                )}
                {onOpenSettings && (
                    <button type="button" className={styles.winBtn} onClick={onOpenSettings} aria-label="Settings" title="Settings">
                        <IconGear size={15} style={{ width: 15, height: 15 }} />
                    </button>
                )}
                <button
                    type="button"
                    className={`${styles.winBtn}${isFullscreen ? ` ${styles.active}` : ""}`}
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
                    aria-pressed={isFullscreen}
                    title={isFullscreen ? "Quitter le plein écran (F / Échap)" : "Plein écran (F)"}
                >
                    {isFullscreen ? <ExitFullscreenIcon /> : <FullscreenIcon />}
                </button>
                <button type="button" className={styles.winBtn} onClick={handleMinimize} aria-label="Minimize">
                    <MinimizeIcon />
                </button>
                <button id="snap-btn" type="button" className={styles.winBtn} onClick={handleToggleMaximize} aria-label={isMaximized ? "Restore" : "Maximize"}>
                    {isMaximized ? <RestoreIcon /> : <MaximizeIcon />}
                </button>
                <button type="button" className={`${styles.winBtn} ${styles.close}`} onClick={handleClose} aria-label="Close">
                    <CloseIcon />
                </button>
            </div>
        </div>
    );
}
