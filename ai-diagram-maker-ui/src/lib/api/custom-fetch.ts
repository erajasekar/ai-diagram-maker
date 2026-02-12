/**
 * Custom fetch implementation for Orval-generated API clients
 * Provides base URL configuration and error handling
 * 
 * Signature matches Orval's expected mutator format:
 * customFetch<T>(url: string, options?: RequestInit): Promise<T>
 */

/**
 * Get the base URL for the Icon API
 * Reads from environment variables, with fallback to localhost
 */
function getApiBaseUrl(): string {
  // In server context, use server-side env vars
  if (typeof window === 'undefined') {
    return process.env.ICON_SEARCH_SERVER_URL || 'http://localhost:3000/api/v1';
  }
  // In client context, use public env vars
  return process.env.NEXT_PUBLIC_ICON_API_URL || 'http://localhost:3000/api/v1';
}

/**
 * Get the API key for authentication
 * Reads from environment variables
 */
function getApiKey(): string | undefined {
  // In server context, use server-side env vars
  if (typeof window === 'undefined') {
    return process.env.ICON_SEARCH_API_KEY;
  }
  // In client context, use public env vars
  return process.env.NEXT_PUBLIC_ICON_API_KEY;
}

/**
 * Custom fetch function for Orval-generated clients
 * Automatically adds base URL, API key, and handles errors
 */
export const customFetch = async <T>(
  url: string,
  options?: RequestInit
): Promise<T> => {
  const API_BASE_URL = getApiBaseUrl();
  const apiKey = getApiKey();
  
  // Construct full URL
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  
  // Merge headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  };
  
  // Add API key if available
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }
  
  try {
    const response = await fetch(fullUrl, {
      ...options,
      headers,
    });
    
    // Return the full response object with data, status, and headers
    // This matches the orval-generated response type structure
    const data = await response.json().catch(() => ({}));
    
    return {
      data,
      status: response.status,
      headers: response.headers,
    } as T;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unknown error occurred during API request');
  }
};

export default customFetch;
