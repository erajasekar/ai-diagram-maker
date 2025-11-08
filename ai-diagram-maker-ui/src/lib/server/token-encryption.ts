/**
 * Token Encryption Service
 * 
 * Provides AES-256-GCM encryption/decryption for OAuth access tokens and refresh tokens.
 * All tokens MUST be encrypted before storage in the database.
 * 
 * Security Requirements:
 * - Uses AES-256-GCM (authenticated encryption)
 * - Random IV for each encryption operation
 * - Auth tag verification on decryption
 * - Key from environment variable only
 * - Never logs plaintext tokens
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { TokenEncryptionError } from '@/types/source-control';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const AUTH_TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits

/**
 * Get encryption key from environment variable
 * @throws {TokenEncryptionError} If key is missing or invalid
 */
function getEncryptionKey(): Buffer {
  const key = process.env.TOKEN_ENCRYPTION_KEY;
  
  if (!key) {
    console.error('RAJA: TOKEN_ENCRYPTION_KEY environment variable is not set');
    throw new TokenEncryptionError(
      'Encryption key not configured. Set TOKEN_ENCRYPTION_KEY environment variable.'
    );
  }
  
  // Key should be a 64-character hex string (32 bytes)
  if (key.length !== 64) {
    console.error('RAJA: TOKEN_ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
    throw new TokenEncryptionError(
      'Invalid encryption key length. Expected 64 hex characters.'
    );
  }
  
  try {
    return Buffer.from(key, 'hex');
  } catch (error) {
    console.error('RAJA: Failed to parse TOKEN_ENCRYPTION_KEY as hex:', error);
    throw new TokenEncryptionError(
      'Invalid encryption key format. Expected hex string.',
      error
    );
  }
}

/**
 * Encrypt a plaintext token using AES-256-GCM
 * 
 * Format: aes-256-gcm:{iv}:{authTag}:{encryptedData}
 * All components are hex-encoded
 * 
 * @param plaintext - The plaintext token to encrypt
 * @returns Encrypted token in the format: algorithm:iv:authTag:ciphertext
 * @throws {TokenEncryptionError} If encryption fails
 * 
 * @example
 * const encrypted = encryptToken('ghp_abc123...')
 * // Returns: 'aes-256-gcm:a1b2c3...:d4e5f6...:g7h8i9...'
 */
export function encryptToken(plaintext: string): string {
  if (!plaintext || typeof plaintext !== 'string') {
    throw new TokenEncryptionError('Token must be a non-empty string');
  }
  
  try {
    const key = getEncryptionKey();
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    // Format: algorithm:iv:authTag:ciphertext
    const result = `${ALGORITHM}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
    
    console.log('RAJA: Token encrypted successfully');
    return result;
  } catch (error) {
    if (error instanceof TokenEncryptionError) {
      throw error;
    }
    console.error('RAJA: Token encryption failed:', error);
    throw new TokenEncryptionError(
      'Failed to encrypt token',
      error
    );
  }
}

/**
 * Decrypt an encrypted token using AES-256-GCM
 * 
 * @param encrypted - Encrypted token in format: algorithm:iv:authTag:ciphertext
 * @returns Decrypted plaintext token
 * @throws {TokenEncryptionError} If decryption fails or auth tag is invalid
 * 
 * @example
 * const decrypted = decryptToken('aes-256-gcm:a1b2c3...:d4e5f6...:g7h8i9...')
 * // Returns: 'ghp_abc123...'
 */
export function decryptToken(encrypted: string): string {
  if (!encrypted || typeof encrypted !== 'string') {
    throw new TokenEncryptionError('Encrypted token must be a non-empty string');
  }
  
  // Validate format
  const parts = encrypted.split(':');
  if (parts.length !== 4) {
    throw new TokenEncryptionError(
      'Invalid encrypted token format. Expected: algorithm:iv:authTag:ciphertext'
    );
  }
  
  const [algorithm, ivHex, authTagHex, ciphertext] = parts;
  
  if (algorithm !== ALGORITHM) {
    throw new TokenEncryptionError(
      `Unsupported encryption algorithm: ${algorithm}. Expected: ${ALGORITHM}`
    );
  }
  
  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = createDecipheriv(algorithm, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    console.log('RAJA: Token decrypted successfully');
    return decrypted;
  } catch (error) {
    if (error instanceof TokenEncryptionError) {
      throw error;
    }
    // Auth tag verification failed or other crypto error
    console.error('RAJA: Token decryption failed (possibly tampered or wrong key):', error);
    throw new TokenEncryptionError(
      'Failed to decrypt token. Token may be corrupted or tampered with.',
      error
    );
  }
}

/**
 * Validate that a token string is encrypted
 * 
 * @param token - Token string to validate
 * @returns true if token is encrypted (matches expected format)
 */
export function isTokenEncrypted(token: string): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  
  const parts = token.split(':');
  return parts.length === 4 && parts[0] === ALGORITHM;
}

/**
 * Generate a new encryption key (for initial setup or key rotation)
 * 
 * @returns 64-character hex string (32 bytes)
 * 
 * @example
 * const newKey = generateEncryptionKey()
 * // Set in .env.local: TOKEN_ENCRYPTION_KEY=abc123...
 */
export function generateEncryptionKey(): string {
  const key = randomBytes(KEY_LENGTH);
  return key.toString('hex');
}

/**
 * Test encryption/decryption roundtrip
 * Used for setup verification
 * 
 * @returns true if encryption key is configured correctly
 */
export function testEncryption(): boolean {
  try {
    const testToken = 'test_token_' + randomBytes(8).toString('hex');
    const encrypted = encryptToken(testToken);
    const decrypted = decryptToken(encrypted);
    
    const success = testToken === decrypted;
    if (success) {
      console.log('RAJA: Encryption test passed');
    } else {
      console.error('RAJA: Encryption test failed - roundtrip mismatch');
    }
    return success;
  } catch (error) {
    console.error('RAJA: Encryption test failed:', error);
    return false;
  }
}

