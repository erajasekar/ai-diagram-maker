import { getConfig } from "@/lib/config";

/**
 * Validate API key from request headers
 * @param request - Next.js Request object
 * @returns true if API key is valid, false otherwise
 */
export function validateApiKey(request: Request): boolean {
  const apiKey = request.headers.get("x-api-key");
  const config = getConfig();
  
  if (!apiKey) {
    return false;
  }
  
  return apiKey === config.apiKey;
}

/**
 * Extract API key from request headers
 * @param request - Next.js Request object
 * @returns API key string or null if not found
 */
export function getApiKey(request: Request): string | null {
  return request.headers.get("x-api-key");
}
