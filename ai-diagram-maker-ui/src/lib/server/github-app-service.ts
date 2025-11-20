/**
 * GitHub App Service
 * 
 * Provides GitHub App-specific functionality:
 * - JWT generation from private key
 * - Installation access token generation
 * - Installation management
 * - Webhook signature validation
 * 
 * Uses caching for installation tokens (50-minute TTL).
 */

import { createHmac, timingSafeEqual } from 'crypto';
import { sign } from 'jsonwebtoken';
import {
  GitHubAppInstallation,
  GitHubAppInstallationToken,
  GitHubAppJWTPayload,
  GitHubAPIError,
  GitHubRepository,
} from '@/types/source-control';
import { installationTokenCache } from './installation-token-cache';

// GitHub API base URL
const GITHUB_API_BASE = 'https://api.github.com';

// Default headers for GitHub API requests
const DEFAULT_HEADERS = {
  'Accept': 'application/vnd.github.v3+json',
  'User-Agent': 'AI-Diagram-Maker-App',
};

/**
 * Get GitHub App configuration from environment variables
 */
function getGitHubAppConfig() {
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY;
  const webhookSecret = process.env.GITHUB_APP_WEBHOOK_SECRET;

  console.log('RAJA: [GitHubAppService] Config check:', {
    hasAppId: !!appId,
    appIdValue: appId,
    hasPrivateKey: !!privateKey,
    privateKeyLength: privateKey?.length,
    hasWebhookSecret: !!webhookSecret,
  });

  if (!appId || !privateKey) {
    throw new Error(
      'RAJA: GitHub App configuration missing. Ensure GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY are set in environment variables.'
    );
  }

  // Decode Base64-encoded private key
  const decodedPrivateKey = Buffer.from(privateKey, 'base64').toString('utf8');

  return {
    appId,
    privateKey: decodedPrivateKey,
    webhookSecret,
  };
}

/**
 * Generate a JWT for GitHub App authentication
 * 
 * JWTs are used to authenticate as the GitHub App itself (not as an installation).
 * They expire after 10 minutes and are used to generate installation access tokens.
 * 
 * @returns JWT string
 * @throws {Error} If private key is invalid or missing
 * 
 * @example
 * const jwt = generateJWT()
 * // Use jwt to make authenticated requests as the app
 */
export function generateJWT(): string {
  const config = getGitHubAppConfig();
  
  const now = Math.floor(Date.now() / 1000);
  
  const payload: GitHubAppJWTPayload = {
    iat: now - 60, // Issued 60 seconds ago (to account for clock skew)
    exp: now + (10 * 60), // Expires in 10 minutes
    iss: parseInt(config.appId, 10), // Issuer is the GitHub App ID (must be integer)
  };

  try {
    // Debug logging
    console.log('RAJA: [GitHubAppService] JWT Payload:', {
      iss: payload.iss,
      issType: typeof payload.iss,
      iat: payload.iat,
      exp: payload.exp,
      appIdRaw: config.appId,
    });
    
    // Check if private key looks valid
    const keyStartsWith = config.privateKey.substring(0, 30);
    console.log('RAJA: [GitHubAppService] Private key starts with:', keyStartsWith);
    console.log('RAJA: [GitHubAppService] Private key length:', config.privateKey.length);
    
    const jwt = sign(payload, config.privateKey, { algorithm: 'RS256' });
    
    console.log('RAJA: [GitHubAppService] Generated JWT (expires in 10 minutes)');
    console.log('RAJA: [GitHubAppService] JWT preview:', jwt.substring(0, 50) + '...');
    
    return jwt;
  } catch (error) {
    console.error('RAJA: [GitHubAppService] Failed to generate JWT:', error);
    throw new Error('Failed to generate GitHub App JWT. Check private key format.');
  }
}

/**
 * Make an authenticated request to GitHub API using JWT
 * 
 * @param jwt - GitHub App JWT
 * @param path - API endpoint path
 * @param options - Fetch options
 * @returns Response data
 * @throws {GitHubAPIError} If request fails
 */
async function githubAppRequest<T>(
  jwt: string,
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = path.startsWith('http') ? path : `${GITHUB_API_BASE}${path}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...DEFAULT_HEADERS,
        'Authorization': `Bearer ${jwt}`,
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }

      console.error('RAJA: [GitHubAppService] API error:', {
        status: response.status,
        path,
        error: errorData,
      });

      throw new GitHubAPIError(
        errorData.message || `GitHub App API request failed with status ${response.status}`,
        'APP_API_ERROR',
        response.status
      );
    }

    const data = await response.json();
    
    console.log('RAJA: [GitHubAppService] API request successful:', { path });
    
    return data as T;
  } catch (error) {
    if (error instanceof GitHubAPIError) {
      throw error;
    }

    console.error('RAJA: [GitHubAppService] Request failed:', error);
    throw new GitHubAPIError(
      error instanceof Error ? error.message : 'GitHub App API request failed',
      'NETWORK_ERROR',
      0,
      undefined,
      error
    );
  }
}

/**
 * Generate an installation access token
 * 
 * Installation access tokens are used to make API requests on behalf of an installation.
 * They expire after 1 hour. This function uses caching to avoid generating tokens frequently.
 * 
 * @param installationId - GitHub App installation ID
 * @param useCache - Whether to use cached token (default: true)
 * @returns Installation access token
 * @throws {GitHubAPIError} If token generation fails
 * 
 * @example
 * const token = await generateInstallationToken('12345678')
 * // Use token to make API requests on behalf of the installation
 */
export async function generateInstallationToken(
  installationId: string,
  useCache: boolean = true
): Promise<string> {
  // Check cache first
  if (useCache) {
    const cachedToken = await installationTokenCache.get(installationId);
    if (cachedToken) {
      return cachedToken;
    }
  }

  // Generate new token
  console.log('RAJA: [GitHubAppService] Generating installation token for installation:', installationId);

  const jwt = generateJWT();
  
  try {
    const tokenData = await githubAppRequest<GitHubAppInstallationToken>(
      jwt,
      `/app/installations/${installationId}/access_tokens`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('RAJA: [GitHubAppService] Installation token generated, expires at:', tokenData.expires_at);

    // Cache the token (async, but don't wait for it)
    installationTokenCache.set(installationId, tokenData.token).catch((error) => {
      console.error('RAJA: [GitHubAppService] Failed to cache token (non-fatal):', error);
    });

    return tokenData.token;
  } catch (error) {
    console.error('RAJA: [GitHubAppService] Failed to generate installation token:', error);
    
    if (error instanceof GitHubAPIError && error.statusCode === 404) {
      throw new GitHubAPIError(
        'Installation not found. The GitHub App may have been uninstalled.',
        'INSTALLATION_NOT_FOUND',
        404
      );
    }

    throw error;
  }
}

/**
 * Get installation details
 * 
 * Fetches metadata about a specific GitHub App installation.
 * 
 * @param installationId - GitHub App installation ID
 * @returns Installation details
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const installation = await getInstallation('12345678')
 * console.log('Installed on:', installation.account.login)
 */
export async function getInstallation(
  installationId: string
): Promise<GitHubAppInstallation> {
  console.log('RAJA: [GitHubAppService] Fetching installation details:', installationId);

  const jwt = generateJWT();
  
  const installation = await githubAppRequest<GitHubAppInstallation>(
    jwt,
    `/app/installations/${installationId}`
  );

  console.log('RAJA: [GitHubAppService] Installation details fetched:', {
    account: installation.account.login,
    accountType: installation.account.type,
  });

  return installation;
}

/**
 * List repositories accessible by an installation
 * 
 * Returns repositories that the installation has access to.
 * 
 * @param installationId - GitHub App installation ID
 * @param options - Pagination options
 * @returns List of repositories
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const result = await listInstallationRepositories('12345678')
 * console.log('Repositories:', result.repositories.length)
 */
export async function listInstallationRepositories(
  installationId: string,
  options?: {
    perPage?: number;
    page?: number;
  }
): Promise<{
  repositories: GitHubRepository[];
  totalCount: number;
}> {
  console.log('RAJA: [GitHubAppService] Listing repositories for installation:', installationId);

  // Generate installation token first
  const installationToken = await generateInstallationToken(installationId);

  const params = new URLSearchParams({
    per_page: (options?.perPage || 100).toString(),
    page: (options?.page || 1).toString(),
  });

  const url = `${GITHUB_API_BASE}/installation/repositories?${params.toString()}`;

  try {
    const response = await fetch(url, {
      headers: {
        ...DEFAULT_HEADERS,
        'Authorization': `Bearer ${installationToken}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }

      console.error('RAJA: [GitHubAppService] Failed to list repositories:', {
        status: response.status,
        error: errorData,
      });

      // Clear cached token if 401 (invalid token)
      if (response.status === 401) {
        installationTokenCache.clear(installationId).catch((error) => {
          console.error('RAJA: [GitHubAppService] Failed to clear token cache (non-fatal):', error);
        });
        throw new GitHubAPIError(
          'Installation token is invalid. Please reconnect your GitHub App.',
          'INVALID_INSTALLATION_TOKEN',
          401
        );
      }

      throw new GitHubAPIError(
        errorData.message || `Failed to list installation repositories`,
        'LIST_REPOSITORIES_ERROR',
        response.status
      );
    }

    const data = await response.json();

    console.log('RAJA: [GitHubAppService] Listed repositories:', {
      count: data.repositories?.length || 0,
      total: data.total_count,
    });

    return {
      repositories: data.repositories || [],
      totalCount: data.total_count || 0,
    };
  } catch (error) {
    if (error instanceof GitHubAPIError) {
      throw error;
    }

    console.error('RAJA: [GitHubAppService] Request failed:', error);
    throw new GitHubAPIError(
      error instanceof Error ? error.message : 'Failed to list installation repositories',
      'NETWORK_ERROR',
      0,
      undefined,
      error
    );
  }
}

/**
 * Validate webhook signature
 * 
 * Verifies that a webhook request came from GitHub by validating its signature.
 * Uses HMAC SHA-256 with the webhook secret.
 * 
 * @param payload - Webhook payload (raw body)
 * @param signature - Signature from X-Hub-Signature-256 header
 * @returns True if signature is valid, false otherwise
 * 
 * @example
 * const isValid = validateWebhookSignature(
 *   JSON.stringify(webhookPayload),
 *   request.headers.get('X-Hub-Signature-256')
 * )
 * if (!isValid) {
 *   return new Response('Invalid signature', { status: 400 })
 * }
 */
export function validateWebhookSignature(
  payload: string,
  signature: string | null
): boolean {
  if (!signature) {
    console.error('RAJA: [GitHubAppService] Webhook signature missing');
    return false;
  }

  const config = getGitHubAppConfig();
  
  if (!config.webhookSecret) {
    console.error('RAJA: [GitHubAppService] Webhook secret not configured');
    return false;
  }

  try {
    // Extract the hash from the signature (format: "sha256=hash")
    const signatureHash = signature.replace('sha256=', '');
    
    // Compute expected signature
    const hmac = createHmac('sha256', config.webhookSecret);
    hmac.update(payload);
    const expectedHash = hmac.digest('hex');

    // Use timing-safe comparison to prevent timing attacks
    const signatureBuffer = Buffer.from(signatureHash, 'hex');
    const expectedBuffer = Buffer.from(expectedHash, 'hex');

    if (signatureBuffer.length !== expectedBuffer.length) {
      console.error('RAJA: [GitHubAppService] Webhook signature length mismatch');
      return false;
    }

    const isValid = timingSafeEqual(signatureBuffer, expectedBuffer);

    if (!isValid) {
      console.error('RAJA: [GitHubAppService] Webhook signature validation failed');
    } else {
      console.log('RAJA: [GitHubAppService] Webhook signature validated successfully');
    }

    return isValid;
  } catch (error) {
    console.error('RAJA: [GitHubAppService] Error validating webhook signature:', error);
    return false;
  }
}

/**
 * Clear cached installation token
 * 
 * Useful when a token is known to be invalid (e.g., after 401 response).
 * 
 * @param installationId - GitHub App installation ID
 * 
 * @example
 * await clearInstallationTokenCache('12345678')
 */
export async function clearInstallationTokenCache(installationId: string): Promise<void> {
  await installationTokenCache.clear(installationId);
}

/**
 * Check if installation token exists in cache
 * 
 * Returns true if a cached token exists for the installation.
 * 
 * @param installationId - GitHub App installation ID
 * @returns True if token is cached, false otherwise
 * 
 * @example
 * const isCached = await isInstallationTokenCached('12345678')
 * console.log('Token cached:', isCached)
 */
export async function isInstallationTokenCached(installationId: string): Promise<boolean> {
  return await installationTokenCache.exists(installationId);
}

