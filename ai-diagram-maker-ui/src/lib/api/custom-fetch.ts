/**
 * Custom fetch implementation for Orval-generated API clients
 * Provides base URL configuration and error handling
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_ICON_API_URL || 'http://localhost:3000/api/v1';

export interface CustomFetchConfig extends RequestInit {
  url: string;
  params?: Record<string, any>;
}

export const customFetch = async <T>(config: CustomFetchConfig): Promise<T> => {
  const { url, params, ...fetchConfig } = config;
  
  // Construct full URL
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  
  // Add query parameters if present
  const urlWithParams = params
    ? `${fullUrl}?${new URLSearchParams(params).toString()}`
    : fullUrl;
  
  // Add default headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchConfig.headers as Record<string, string>),
  };
  
  // Add API key if available
  const apiKey = process.env.NEXT_PUBLIC_ICON_API_KEY;
  if (apiKey) {
    headers['X-API-Key'] = apiKey;
  }
  
  try {
    const response = await fetch(urlWithParams, {
      ...fetchConfig,
      headers,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.message || `HTTP ${response.status}: ${response.statusText}`
      );
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('An unknown error occurred');
  }
};

export default customFetch;
