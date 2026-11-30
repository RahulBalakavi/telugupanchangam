import { createHmac, createPublicKey, randomBytes, timingSafeEqual, verify, type JsonWebKey } from "node:crypto";

export type Provider = "google" | "apple";

export interface Jwks {
  keys: (JsonWebKey & { kid?: string })[];
}

export interface Identity {
  subject: string;
  name?: string;
}

export interface VerifyOptions {
  audiences: string[];
  secret: string;
  now: number;
  fetchJwks: (url: string) => Promise<Jwks>;
  browserId: string;
}

const PROVIDERS: Record<Provider, { jwksUrl: string; issuers: string[] }> = {
  google: { jwksUrl: "https://www.googleapis.com/oauth2/v3/certs", issuers: ["https://accounts.google.com", "accounts.google.com"] },
  apple: { jwksUrl: "https://appleid.apple.com/auth/keys", issuers: ["https://appleid.apple.com"] },
};

const NONCE_TTL_MS = 10 * 60 * 1000;
const JWKS_TTL_MS = 60 * 60 * 1000;
export const SESSION_TTL_MS = 180 * 24 * 60 * 60 * 1000;

const jwksCache = new Map<string, { at: number; jwks: Jwks }>();

/**
 * Signs a value with the session secret.
 */
function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

/**
 * Compares two strings without leaking where they differ.
 */
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Fetches a provider's signing keys over the network, reusing them for an hour.
 */
export async function fetchJwksCached(url: string): Promise<Jwks> {
  const cached = jwksCache.get(url);
  if (cached && Date.now() - cached.at < JWKS_TTL_MS) return cached.jwks;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load signing keys: ${response.status}`);
  const jwks = (await response.json()) as Jwks;
  jwksCache.set(url, { at: Date.now(), jwks });
  return jwksCache.get(url)!.jwks;
}

/**
 * Issues a short-lived nonce the sign-in page hands to the provider, tied to one browser's id cookie,
 * so a captured ID token cannot be replayed later or from another browser.
 */
export function issueNonce(secret: string, now: number, browserId: string): string {
  const body = `${now}.${randomBytes(9).toString("base64url")}`;
  return `${body}.${sign(`nonce:${body}:${browserId}`, secret)}`;
}

/**
 * Reports whether a nonce was issued by this server to this browser within the last ten minutes.
 */
function nonceIsFresh(nonce: string, secret: string, now: number, browserId: string): boolean {
  if (!browserId) return false;
  const parts = nonce.split(".");
  if (parts.length !== 3) return false;
  const body = `${parts[0]}.${parts[1]}`;
  const issuedAt = Number(parts[0]);
  return safeEqual(parts[2], sign(`nonce:${body}:${browserId}`, secret)) && now - issuedAt >= 0 && now - issuedAt <= NONCE_TTL_MS;
}

/**
 * Verifies a Google or Apple ID token and returns who it identifies.
 *
 * Checks the RS256 signature against the provider's published keys, then the issuer, audience,
 * expiry and that the token carries a nonce this server issued recently. Throws on any failure.
 */
export async function verifyIdToken(provider: Provider, idToken: string, options: VerifyOptions): Promise<Identity> {
  const [headerPart, payloadPart, signaturePart] = idToken.split(".");
  if (!headerPart || !payloadPart || !signaturePart) throw new Error("Malformed token");
  const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
  const claims = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
  if (header.alg !== "RS256") throw new Error("Unsupported algorithm");

  const { jwksUrl, issuers } = PROVIDERS[provider];
  const jwks = await options.fetchJwks(jwksUrl);
  const jwk = jwks.keys.find(key => key.kid === header.kid);
  if (!jwk) throw new Error("Unknown signing key");
  const valid = verify(
    "RSA-SHA256",
    Buffer.from(`${headerPart}.${payloadPart}`),
    createPublicKey({ key: jwk, format: "jwk" }),
    Buffer.from(signaturePart, "base64url"),
  );
  if (!valid) throw new Error("Bad signature");

  const audiences: string[] = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!issuers.includes(claims.iss)) throw new Error("Wrong issuer");
  if (!audiences.some(audience => options.audiences.includes(audience))) throw new Error("Wrong audience");
  if (typeof claims.exp !== "number" || claims.exp * 1000 <= options.now) throw new Error("Token expired");
  if (typeof claims.nonce !== "string" || !nonceIsFresh(claims.nonce, options.secret, options.now, options.browserId)) throw new Error("Bad nonce");
  if (typeof claims.sub !== "string" || !claims.sub) throw new Error("No subject");
  return { subject: claims.sub, name: typeof claims.name === "string" ? claims.name : undefined };
}

/**
 * Builds the signed session cookie value for a user.
 */
export function createSession(userId: string, secret: string, now: number): string {
  const body = `${userId}.${now + SESSION_TTL_MS}`;
  return `${body}.${sign(`session:${body}`, secret)}`;
}

/**
 * Returns the user id from a session cookie value, or null when it is forged or expired.
 */
export function readSession(value: string | undefined, secret: string, now: number): string | null {
  const parts = (value || "").split(".");
  if (parts.length !== 3) return null;
  const body = `${parts[0]}.${parts[1]}`;
  if (!safeEqual(parts[2], sign(`session:${body}`, secret))) return null;
  return Number(parts[1]) > now ? parts[0] : null;
}
