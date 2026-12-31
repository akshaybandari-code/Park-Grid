import crypto from 'crypto';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

function readTrimmed(name) {
  const raw = process.env[name];
  return typeof raw === 'string' ? raw.trim() : '';
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: readTrimmed('NODE_ENV') || 'development',
  mongoUri: readTrimmed('MONGODB_URI'),
  mongoDbName: 'parkgrid',
  jwtSecret: readTrimmed('JWT_SECRET'),
  clientUrl: readTrimmed('CLIENT_URL'),
  allowedOrigins: readTrimmed('ALLOWED_ORIGINS'),
  appUrl: readTrimmed('APP_URL'),
};

export function isProduction() {
  return env.nodeEnv === 'production';
}

export function isJwtConfigured() {
  return env.jwtSecret.length > 0;
}

export function getJwtSecret() {
  if (!env.jwtSecret) {
    const err = new Error(
      'JWT_SECRET is not configured in server environment variables. Set JWT_SECRET in .env or Secrets before issuing or verifying authentication tokens.'
    );
    err.statusCode = 503;
    throw err;
  }
  return env.jwtSecret;
}

export function getEncryptionKey() {
  const secret = getJwtSecret();
  return crypto.createHash('sha256').update(secret).digest();
}

export function sanitizeSecretText(message) {
  if (typeof message !== 'string') {
    return 'An unexpected server error occurred';
  }
  return message
    .replace(/mongodb(\+srv)?:\/\/[^\s"'`]+/gi, '[REDACTED_MONGO_URI]')
    .replace(/(password|pwd|token|secret)=([^&\s]+)/gi, '$1=[REDACTED]');
}

export function validateEnvironment() {
  if (isProduction()) {
    if (!env.jwtSecret) {
      throw new Error(
        '[Config] Fatal: JWT_SECRET is missing. Production startup halted. Set a strong JWT_SECRET environment variable.'
      );
    }
    if (env.jwtSecret.length < 16) {
      throw new Error(
        '[Config] Fatal: JWT_SECRET is too short for production (minimum 16 characters, 32+ recommended).'
      );
    }
    if (!env.mongoUri) {
      throw new Error(
        '[Config] Fatal: MONGODB_URI is missing. Production startup halted. Configure your MongoDB Atlas connection string.'
      );
    }
  } else {
    if (!env.jwtSecret) {
      console.warn(
        '[Config] WARNING: JWT_SECRET is not set. Auth token signing and QR encryption are disabled until JWT_SECRET is configured in .env or Secrets.'
      );
    } else if (env.jwtSecret.length < 32) {
      console.warn(
        '[Config] WARNING: JWT_SECRET is shorter than 32 characters. A 32+ character secret is recommended.'
      );
    }
    if (!env.mongoUri) {
      console.warn(
        '[Config] WARNING: MONGODB_URI is not set. Configure your MongoDB Atlas connection string to enable database operations.'
      );
    }
  }
}
