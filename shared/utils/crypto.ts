import { randomBytes, createHash } from "node:crypto";

/**
 * Generates a URL-safe random token for email verification / password reset
 * links, and returns both the raw token (sent to the user) and its SHA-256
 * hash (persisted in the DB). We never store the raw token — if the database
 * were ever leaked, stored hashes alone can't be replayed as valid tokens.
 */
export function generateSecureToken(byteLength = 32): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(byteLength).toString("hex");
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}
