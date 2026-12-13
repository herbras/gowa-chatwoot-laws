/**
 * Signature checks for both directions of traffic.
 *
 * GoWA signs <timestamp>.<body> with HMAC-SHA256 in X-Webhook-Signature-256 and
 * keeps the older X-Hub-Signature-256 over the body alone. Chatwoot signs
 * <timestamp>.<body> in X-Chatwoot-Signature with the inbox secret.
 *
 * The timestamp check is the replay guard. Skipping it turns both checks into a
 * formality: a captured request would verify forever.
 */

const encoder = new TextEncoder();

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function isFresh(timestamp: string | null, nowSeconds: number, maxAgeSeconds: number): boolean {
  if (timestamp === null) return false;
  const value = Number(timestamp);
  if (!Number.isFinite(value)) return false;
  return Math.abs(nowSeconds - value) <= maxAgeSeconds;
}

export interface VerifyOptions {
  readonly nowSeconds?: number;
  readonly maxAgeSeconds?: number;
}

export async function verifyGowaSignature(
  rawBody: string,
  headers: Headers,
  secret: string,
  options: VerifyOptions = {},
): Promise<boolean> {
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const maxAgeSeconds = options.maxAgeSeconds ?? 300;
  const timestamp = headers.get("x-webhook-timestamp");

  if (!isFresh(timestamp, nowSeconds, maxAgeSeconds)) return false;

  const expected = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  const received = (headers.get("x-webhook-signature-256") ?? "").replace(/^sha256=/, "");
  return constantTimeEqual(expected, received);
}

export async function verifyChatwootSignature(
  rawBody: string,
  headers: Headers,
  secret: string,
  options: VerifyOptions = {},
): Promise<boolean> {
  const nowSeconds = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  const maxAgeSeconds = options.maxAgeSeconds ?? 300;
  const timestamp = headers.get("x-chatwoot-timestamp");

  if (!isFresh(timestamp, nowSeconds, maxAgeSeconds)) return false;

  const expected = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  const received = (headers.get("x-chatwoot-signature") ?? "").replace(/^sha256=/, "");
  return constantTimeEqual(expected, received);
}
