// Shared inline SVG icons. All use `currentColor` so they inherit text colour.
import React from 'react';

type IconProps = {
    size?: number;
    className?: string;
    style?: React.CSSProperties;
    title?: string;
};

/** Pixel-art dollar sign — the ValoVault mark. */
export function IconDollar({ size = 16, className, style, title }: IconProps) {
    const h = size;
    const w = (size * 40) / 64; // glyph is 40 wide x 64 tall
    return (
        <svg width={w} height={h} viewBox="0 -4 40 64" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <g fill="currentColor">
                <rect x="0" y="0" width="40" height="8" />
                <rect x="0" y="8" width="8" height="16" />
                <rect x="0" y="24" width="40" height="8" />
                <rect x="32" y="32" width="8" height="16" />
                <rect x="0" y="48" width="40" height="8" />
                <rect x="16" y="-4" width="8" height="64" />
            </g>
        </svg>
    );
}

/** Dice (random favorite). */
export function IconDice({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" strokeWidth="2" />
            <circle cx="8" cy="8" r="1.6" fill="currentColor" />
            <circle cx="16" cy="8" r="1.6" fill="currentColor" />
            <circle cx="12" cy="12" r="1.6" fill="currentColor" />
            <circle cx="8" cy="16" r="1.6" fill="currentColor" />
            <circle cx="16" cy="16" r="1.6" fill="currentColor" />
        </svg>
    );
}

/** Link / charm (gun buddy). */
export function IconLink({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M9.5 14.5l5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M8 11l-1.8 1.8a3.5 3.5 0 004.95 4.95L13 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M16 13l1.8-1.8a3.5 3.5 0 00-4.95-4.95L11 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/** Reset / undo. */
export function IconReset({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M4 12a8 8 0 108-8 8 8 0 00-6.5 3.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 4v4h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/** Check mark. */
export function IconCheck({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/** Chevron (points down by default; rotate for up / left / right). */
export function IconChevron({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M5 9l7 7 7-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/** Gear / settings. */
export function IconGear({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="2" />
            <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}

/** Crosshair / aim target (ValoAim launcher). */
export function IconTarget({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="12" r="1.6" fill="currentColor" />
        </svg>
    );
}

/** Side panel toggle (show / hide the presets column). */
export function IconSidebar({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <rect x="3" y="4.5" width="18" height="15" rx="2" stroke="currentColor" strokeWidth="2" />
            <line x1="15" y1="4.5" x2="15" y2="19.5" stroke="currentColor" strokeWidth="2" />
        </svg>
    );
}

/** Shuffle / random arrows (Valorant's native random-favorite marker). */
export function IconShuffle({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M16 3h5v5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 20 21 3" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M21 16v5h-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="m15 15 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 4l5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/** Star — outline by default, solid when `filled` (wishlist toggle). */
export function IconStar({ size = 16, className, style, title, filled = false }: IconProps & { filled?: boolean }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.4l-5.8 3.0 1.1-6.47-4.7-4.58 6.5-.95z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
    );
}

/** Bell (wishlist / store alert). */
export function IconBell({ size = 16, className, style, title }: IconProps) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
            <path d="M6 9a6 6 0 1112 0c0 4 1.2 5.5 2 6.5H4c.8-1 2-2.5 2-6.5z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <path d="M10 19a2 2 0 004 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
    );
}
