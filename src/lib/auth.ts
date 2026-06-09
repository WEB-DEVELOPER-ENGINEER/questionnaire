import crypto from 'node:crypto';

const SESSION_COOKIE = 'auth_session';
const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function getSecret(): string {
  return process.env.SESSION_SECRET || 'fallback-dev-secret-please-set-SESSION_SECRET';
}

export function getAdminCredentials(): { email: string; password: string } {
  return {
    email: process.env.ADMIN_EMAIL || 'info@primemetric.net',
    password: process.env.ADMIN_PASSWORD || 'SuperAdminLaw123',
  };
}

export function verifyCredentials(email: string, password: string): boolean {
  const { email: adminEmail, password: adminPassword } = getAdminCredentials();
  if (!email || !password) return false;

  // Constant-time comparison to avoid timing attacks
  const emailMatch =
    email.length === adminEmail.length &&
    crypto.timingSafeEqual(Buffer.from(email), Buffer.from(adminEmail));
  const passwordMatch =
    password.length === adminPassword.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(adminPassword));

  return emailMatch && passwordMatch;
}

function sign(payload: string): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(payload)
    .digest('hex');
}

export function createSessionToken(): string {
  const issuedAt = Date.now().toString();
  const signature = sign(issuedAt);
  return `${issuedAt}.${signature}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const [issuedAt, signature] = token.split('.');
  if (!issuedAt || !signature) return false;

  const expected = sign(issuedAt);
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return false;
  }

  const issuedMs = Number(issuedAt);
  if (!Number.isFinite(issuedMs)) return false;
  const ageSeconds = (Date.now() - issuedMs) / 1000;
  return ageSeconds >= 0 && ageSeconds < SESSION_TTL_SECONDS;
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_MAX_AGE = SESSION_TTL_SECONDS;
