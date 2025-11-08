/**
 * Responsive breakpoint constants
 * These values align with Tailwind CSS default breakpoints
 * 
 * Mobile: < 768px (sm and below)
 * Tablet/Medium: >= 768px and < 1024px (md)
 * Desktop: >= 1024px (lg and above)
 * 
 * For this application:
 * - Mobile layout: < 1024px (includes mobile and tablet)
 * - Desktop layout: >= 1024px (large and extra-large screens)
 */

export const BREAKPOINTS = {
    // Tailwind breakpoints
    SM: 640,   // Small devices
    MD: 768,   // Medium devices (tablets)
    LG: 1024,  // Large devices (desktops)
    XL: 1280,  // Extra large devices
    '2XL': 1536, // 2X Extra large devices

    // Application-specific breakpoints
    MOBILE_MAX: 1023,    // Maximum width for mobile layout (< lg)
    DESKTOP_MIN: 1024,   // Minimum width for desktop layout (>= lg)
} as const;

/**
 * Check if current viewport is mobile/tablet (< 1024px)
 */
export const isMobileViewport = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < BREAKPOINTS.DESKTOP_MIN;
};

/**
 * Check if current viewport is desktop (>= 1024px)
 */
export const isDesktopViewport = (): boolean => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= BREAKPOINTS.DESKTOP_MIN;
};

/**
 * Get media query string for mobile/tablet layout
 */
export const getMobileMediaQuery = (): string => {
    return `(max-width: ${BREAKPOINTS.MOBILE_MAX}px)`;
};

/**
 * Get media query string for desktop layout
 */
export const getDesktopMediaQuery = (): string => {
    return `(min-width: ${BREAKPOINTS.DESKTOP_MIN}px)`;
};
