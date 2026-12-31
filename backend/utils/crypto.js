import crypto from 'crypto';
import { getEncryptionKey } from '../config/env.js';

export function generateOpaqueQrToken() {
  return 'PKG:' + crypto.randomBytes(24).toString('hex');
}

export function hashQrToken(token) {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

export function encryptQrToken(token) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return iv.toString('hex') + ':' + tag.toString('hex') + ':' + encrypted.toString('hex');
}

export function decryptQrToken(payload) {
  try {
    const key = getEncryptionKey();
    const parts = payload.split(':');
    const ivHex = parts[0];
    const tagHex = parts[1];
    const encHex = parts[2];
    if (!ivHex || !tagHex || !encHex) return null;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function generateBookingCode() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return 'PKG-' + y + m + d + '-' + rand;
}
