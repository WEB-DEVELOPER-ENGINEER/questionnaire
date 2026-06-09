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
  if (email.length !== adminEmail.length || password.length !== adminPassword.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < email.length; i++) {
    diff |= email.charCodeAt(i) ^ adminEmail.charCodeAt(i);
  }
  for (let i = 0; i < password.length; i++) {
    diff |= password.charCodeAt(i) ^ adminPassword.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

async function hmacSha256(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return bytesToHex(new Uint8Array(sig));
}

export async function createSessionToken(): Promise<string> {
  const issuedAt = Date.now().toString();
  const signature = await hmacSha256(issuedAt);
  return `${issuedAt}.${signature}`;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;
  const [issuedAt, signature] = token.split('.');
  if (!issuedAt || !signature) return false;

  let expected: string;
  try {
    expected = await hmacSha256(issuedAt);
  } catch {
    return false;
  }

  if (!timingSafeStringEqual(signature, expected)) return false;

  const issuedMs = Number(issuedAt);
  if (!Number.isFinite(issuedMs)) return false;
  const ageSeconds = (Date.now() - issuedMs) / 1000;
  return ageSeconds >= 0 && ageSeconds < SESSION_TTL_SECONDS;
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const SESSION_MAX_AGE = SESSION_TTL_SECONDS;
