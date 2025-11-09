/**
 * GitHub OAuth Service
 * 
 * Handles GitHub OAuth 2.0 flow for private repository access:
 * 1. Initiate OAuth flow (generate authorization URL)
 * 2. Handle OAuth callback (exchange code for access token)
 * 3. Validate access token
 * 
 * Security:
 * - Uses state parameter to prevent CSRF attacks
 * - Tokens are encrypted before storage
 * - Scopes: repo (full access to private repos), read:user (user metadata)
 */

import {
  GitHubOAuthState,
  GitHubAccessTokenResponse,
  GitHubUser,
  OAuthError,
  TokenValidationResult,
} from '@/types/source-control';
import { randomBytes } from 'crypto';
import { createSourceControlConnection } from '@/prisma/sourceControlFunctions';
import { encryptToken } from './token-encryption';

// Environment variables
const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID;
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET;
const GITHUB_CALLBACK_URL = process.env.GITHUB_CALLBACK_URL || '/api/auth/github/callback';

// OAuth endpoints
const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

// OAuth scopes needed for private repository access
const GITHUB_SCOPES = ['repo', 'read:user'];

/**
 * Validate GitHub OAuth configuration
 * @throws {OAuthError} If required environment variables are missing
 */
function validateOAuthConfig(): void {
  if (!GITHUB_CLIENT_ID) {
    console.error('RAJA: GITHUB_CLIENT_ID environment variable is not set');
    throw new OAuthError(
      'GitHub OAuth not configured. Set GITHUB_CLIENT_ID environment variable.',
      'MISSING_CLIENT_ID'
    );
  }

  if (!GITHUB_CLIENT_SECRET) {
    console.error('RAJA: GITHUB_CLIENT_SECRET environment variable is not set');
    throw new OAuthError(
      'GitHub OAuth not configured. Set GITHUB_CLIENT_SECRET environment variable.',
      'MISSING_CLIENT_SECRET'
    );
  }
}

/**
 * Generate a secure random state parameter for CSRF protection
 */
function generateState(params: {
  userId: string;
  workspaceId?: string;
  redirectUrl?: string;
}): string {
  const nonce = randomBytes(16).toString('hex');
  const state: GitHubOAuthState = {
    userId: params.userId,
    workspaceId: params.workspaceId,
    redirectUrl: params.redirectUrl,
    nonce,
    createdAt: new Date().toISOString(),
  };

  // Encode state as base64
  return Buffer.from(JSON.stringify(state)).toString('base64url');
}

/**
 * Parse and validate state parameter
 * @throws {OAuthError} If state is invalid or expired
 */
function parseState(stateParam: string): GitHubOAuthState {
  try {
    const decoded = Buffer.from(stateParam, 'base64url').toString('utf8');
    const state: GitHubOAuthState = JSON.parse(decoded);

    // Validate state structure
    if (!state.userId || !state.nonce || !state.createdAt) {
      throw new Error('Invalid state structure');
    }

    // Check if state is expired (15 minutes)
    const createdAt = new Date(state.createdAt);
    const now = new Date();
    const ageMinutes = (now.getTime() - createdAt.getTime()) / 1000 / 60;

    if (ageMinutes > 15) {
      throw new Error('State expired');
    }

    return state;
  } catch (error) {
    console.error('RAJA: Failed to parse OAuth state:', error);
    throw new OAuthError(
      'Invalid or expired OAuth state. Please try connecting again.',
      'INVALID_STATE',
      error
    );
  }
}

/**
 * Validate OAuth state for callback route
 * Returns parsed state if valid, null if invalid
 */
export async function validateOAuthState(
  state: string,
  userId: string
): Promise<GitHubOAuthState | null> {
  try {
    const parsedState = parseState(state);
    
    // Verify userId matches
    if (parsedState.userId !== userId) {
      console.log('[RAJA] OAuth state userId mismatch');
      return null;
    }
    
    return parsedState;
  } catch (error) {
    console.error('[RAJA] OAuth state validation failed:', error);
    return null;
  }
}

/**
 * Initiate GitHub OAuth flow
 * 
 * Generates an authorization URL that redirects the user to GitHub
 * to authorize the application.
 * 
 * @param userId - User ID initiating the OAuth flow
 * @param workspaceId - Optional workspace ID to associate after OAuth
 * @returns Object with authUrl and state parameter
 * @throws {OAuthError} If OAuth is not configured
 * 
 * @example
 * const { authUrl, state } = await initiateOAuthFlow('user123', 'ws456')
 * // Redirect user to: authUrl
 */
export async function initiateOAuthFlow(
  userId: string,
  workspaceId?: string
): Promise<{ authUrl: string; state: string }> {
  validateOAuthConfig();

  const state = generateState({
    userId,
    workspaceId,
  });

  const authUrl = new URL(GITHUB_AUTHORIZE_URL);
  authUrl.searchParams.set('client_id', GITHUB_CLIENT_ID!);
  authUrl.searchParams.set('redirect_uri', GITHUB_CALLBACK_URL);
  authUrl.searchParams.set('scope', GITHUB_SCOPES.join(' '));
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('allow_signup', 'true');

  console.log('RAJA: GitHub OAuth flow initiated for user:', userId);
  return { authUrl: authUrl.toString(), state };
}

/**
 * Exchange authorization code for access token
 * 
 * @param code - Authorization code from GitHub callback
 * @returns Access token response
 * @throws {OAuthError} If token exchange fails
 */
async function exchangeCodeForToken(code: string): Promise<GitHubAccessTokenResponse> {
  validateOAuthConfig();

  try {
    const response = await fetch(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: GITHUB_CALLBACK_URL,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('RAJA: GitHub token exchange failed:', response.status, error);
      throw new Error(`Token exchange failed: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      console.error('RAJA: GitHub OAuth error:', data.error, data.error_description);
      throw new Error(data.error_description || data.error);
    }

    if (!data.access_token) {
      console.error('RAJA: No access token in response:', data);
      throw new Error('No access token received from GitHub');
    }

    console.log('RAJA: GitHub access token obtained successfully');
    return data as GitHubAccessTokenResponse;
  } catch (error) {
    console.error('RAJA: Token exchange error:', error);
    throw new OAuthError(
      'Failed to exchange authorization code for access token',
      'TOKEN_EXCHANGE_FAILED',
      error
    );
  }
}

/**
 * Fetch GitHub user information using access token
 * 
 * @param accessToken - GitHub access token
 * @returns GitHub user information
 * @throws {OAuthError} If user fetch fails
 */
async function fetchGitHubUser(accessToken: string): Promise<GitHubUser> {
  try {
    const response = await fetch(GITHUB_USER_URL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'AI-Diagram-Maker',
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('RAJA: GitHub user fetch failed:', response.status, error);
      throw new Error(`User fetch failed: ${response.status}`);
    }

    const user = await response.json();
    console.log('RAJA: GitHub user fetched successfully:', user.login);
    return user as GitHubUser;
  } catch (error) {
    console.error('RAJA: User fetch error:', error);
    throw new OAuthError(
      'Failed to fetch GitHub user information',
      'USER_FETCH_FAILED',
      error
    );
  }
}

/**
 * Handle GitHub OAuth callback
 * 
 * Exchanges code for token, fetches user info, and creates connection in database.
 * 
 * @param code - Authorization code from GitHub
 * @param state - State parameter for CSRF protection (validated in callback route)
 * @param userId - Authenticated user ID
 * @returns Created source control connection
 * @throws {OAuthError} If callback handling fails
 * 
 * @example
 * const connection = await handleOAuthCallback('code123', 'state789', 'userId')
 * console.log('Connected:', connection.displayName)
 */
export async function handleOAuthCallback(
  code: string,
  state: string,
  userId: string
) {
  // Exchange code for access token
  const tokenResponse = await exchangeCodeForToken(code);

  // Fetch user information
  const user = await fetchGitHubUser(tokenResponse.access_token);

  console.log('RAJA: OAuth callback - creating connection for user:', user.login);

  // Encrypt access token before storage
  const encryptedAccessToken = encryptToken(tokenResponse.access_token);

  // Create source control connection in database
  const connection = await createSourceControlConnection({
    userId,
    provider: 'github',
    displayName: user.login,
    accessToken: encryptedAccessToken,
    refreshToken: null, // GitHub OAuth tokens don't have refresh tokens
    metadata: {
      username: user.login,
      avatar_url: user.avatar_url,
      profile_url: user.html_url,
      account_id: user.id.toString(),
      email: user.email || undefined,
    },
  });

  console.log('RAJA: GitHub connection created:', connection.id, connection.displayName);

  return connection;
}

/**
 * Validate a GitHub access token
 * 
 * Checks if the token is still valid by making a test API call.
 * 
 * @param accessToken - GitHub access token to validate
 * @returns Validation result with user info if valid
 * 
 * @example
 * const result = await validateAccessToken(token)
 * if (!result.valid) {
 *   // Token is invalid or revoked, prompt re-authentication
 * }
 */
export async function validateAccessToken(accessToken: string): Promise<TokenValidationResult> {
  try {
    const response = await fetch(GITHUB_USER_URL, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'AI-Diagram-Maker',
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        console.log('RAJA: Access token is invalid or expired');
        return {
          valid: false,
          error: 'Token is invalid or has been revoked',
        };
      }

      throw new Error(`Token validation failed: ${response.status}`);
    }

    const user = await response.json();
    const scopes = response.headers.get('X-OAuth-Scopes')?.split(', ') || [];

    // Parse rate limit headers
    const rateLimit = {
      limit: parseInt(response.headers.get('X-RateLimit-Limit') || '0', 10),
      remaining: parseInt(response.headers.get('X-RateLimit-Remaining') || '0', 10),
      reset: parseInt(response.headers.get('X-RateLimit-Reset') || '0', 10),
      used: parseInt(response.headers.get('X-RateLimit-Used') || '0', 10),
      resource: 'core',
    };

    console.log('RAJA: Access token is valid for user:', user.login);

    return {
      valid: true,
      user: user as GitHubUser,
      scopes,
      rateLimit,
    };
  } catch (error) {
    console.error('RAJA: Token validation error:', error);
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Token validation failed',
    };
  }
}

/**
 * Refresh GitHub access token
 * 
 * Note: GitHub personal access tokens do not expire automatically.
 * This function is a placeholder for future support of GitHub Apps
 * which do have token expiration and refresh.
 * 
 * @param _refreshToken - Refresh token (not used for personal access tokens)
 * @returns New access token
 * @throws {OAuthError} Always throws (not supported for personal access tokens)
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function refreshAccessToken(_refreshToken: string): Promise<never> {
  console.warn('RAJA: GitHub OAuth tokens do not support refresh. User must re-authenticate.');
  throw new OAuthError(
    'GitHub personal access tokens do not support refresh. Please reconnect your account.',
    'REFRESH_NOT_SUPPORTED'
  );
}

