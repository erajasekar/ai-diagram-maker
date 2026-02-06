import { Icon } from "../types/icon";
import { TRAILING_SLASH_REGEX, RELATIVE_PATH_START_REGEX } from "./regex-constants";

/**
 * Get the application domain URL from environment variables
 * Falls back to localhost for development if not set
 */
function getAppUrl(): string {
  // For Next.js, use NEXT_PUBLIC_APP_URL for flexibility (works both server and client side)
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  
  if (!appUrl) {
    // Fallback for development
    const port = process.env.PORT || "3000";
    console.warn(
      `[RAJA] NEXT_PUBLIC_APP_URL not set in environment. Falling back to http://localhost:${port}`
    );
    return `http://localhost:${port}`;
  }
  
  // Remove trailing slash if present
  return appUrl.replace(TRAILING_SLASH_REGEX, "");
}

/**
 * Transform icon URL to full URL with domain for local icons
 * Terrastruct icons already have full URLs, so they're returned unchanged
 * 
 * @param icon - Icon object with url and storageSource
 * @returns Icon with transformed URL
 */
export function transformIconUrl(icon: Icon): Icon {
  // Only transform local icons with relative paths
  if (icon.storageSource === "local" && RELATIVE_PATH_START_REGEX.test(icon.url)) {
    const appUrl = getAppUrl();
    return {
      ...icon,
      url: `${appUrl}${icon.url}`,
    };
  }
  
  // Return unchanged for terrastruct or already absolute URLs
  return icon;
}

/**
 * Transform multiple icons URLs
 * 
 * @param icons - Array of icon objects
 * @returns Array of icons with transformed URLs
 */
export function transformIconUrls(icons: Icon[]): Icon[] {
  return icons.map(transformIconUrl);
}
