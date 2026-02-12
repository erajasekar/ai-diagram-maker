/**
 * Custom fetch implementation for Orval-generated API clients
 * Provides base URL configuration and error handling
 * 
 * Signature matches Orval's expected mutator format:
 * customFetch<T>(url: string, options?: RequestInit): Promise<T>
 */

import { config } from '@/lib/config';

/**
 * Get the base URL for the Icon API
 * Reads from centralized config
 */
function getApiBaseUrl(): string {
  // In server context, use server-side env vars
  if (typeof window === 'undefined') {
    return config.icon.serverUrl || 'http://localhost:3000/api/v1';
  }
  // In client context, use public env vars
  return process.env.NEXT_PUBLIC_ICON_API_URL || 'http://localhost:3000/api/v1';
}

/**
 * Get the API key for authentication
 * Reads from centralized config
 */
function getApiKey(): string | undefined {
  // In server context, use server-side env vars
  if (typeof window === 'undefined') {
    return config.icon.apiKey;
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
  console.log('ICON_SEARCH_API fullUrl', fullUrl);
  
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
