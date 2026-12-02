import { createPrivateKey, sign, type KeyObject } from "crypto";

/**
 * Firebase Cloud Messaging (HTTP v1) for the Android app, authenticated as a service account with only the
 * "Firebase Cloud Messaging API Admin" role. Env: FCM_SERVICE_ACCOUNT (the service account's JSON key).
 *
 * Messages are data-only: the app builds the notification itself, with its own channel, actions and deep links,
 * exactly like its local warning alerts.
 */

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const CONCURRENCY = 50;

interface FcmConfig {
  projectId: string;
  clientEmail: string;
  key: KeyObject;
}

export interface FcmMessage {
  deviceId: string;
  token: string;
  /** String values only (FCM data payload). */
  data: Record<string, string>;
  collapseKey?: string;
  /** When FCM stops trying to deliver it. */
  expiresAt?: Date;
}

export interface FcmResult {
  deviceId: string;
  status: number;
  reason?: string;
}

let cachedConfig: FcmConfig | null | undefined;
let cachedToken: { value: string; expiresAt: number } | null = null;

function config(): FcmConfig | null {
  if (cachedConfig !== undefined) return cachedConfig;
  const raw = process.env.FCM_SERVICE_ACCOUNT;
  cachedConfig = null;
  if (raw) {
    const account = JSON.parse(raw) as { project_id?: string; client_email?: string; private_key?: string };
    if (account.project_id && account.client_email && account.private_key) {
      cachedConfig = {
        projectId: account.project_id,
        clientEmail: account.client_email,
        key: createPrivateKey(account.private_key.replace(/\\n/g, "\n")),
      };
    }
  }
  return cachedConfig;
}

export function isFcmConfigured(): boolean {
  return config() !== null;
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

/** OAuth access token from a self-signed service account JWT; reused until a few minutes before it expires. */
async function accessToken(fcm: FcmConfig, now = Date.now()): Promise<string> {
  if (cachedToken && now < cachedToken.expiresAt - 5 * 60 * 1000) return cachedToken.value;
  const iat = Math.floor(now / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(
    JSON.stringify({ iss: fcm.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 }),
  );
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), fcm.key);
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${base64url(signature)}`,
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`FCM auth failed with ${response.status}.`);
  const data = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: data.access_token, expiresAt: now + data.expires_in * 1000 };
  return data.access_token;
}

/** The token is gone for good: the app was uninstalled, or the token belongs to another Firebase project. */
export function isFcmUnregistered(result: FcmResult): boolean {
  return (
    result.reason === "UNREGISTERED" ||
    result.reason === "SENDER_ID_MISMATCH" ||
    (result.status === 404 && !result.reason)
  );
}

async function sendOne(fcm: FcmConfig, bearer: string, message: FcmMessage, now: number): Promise<FcmResult> {
  const ttlSeconds = message.expiresAt
    ? Math.max(0, Math.floor((message.expiresAt.getTime() - now) / 1000))
    : undefined;
  try {
    const response = await fetch(`https://fcm.googleapis.com/v1/projects/${fcm.projectId}/messages:send`, {
      method: "POST",
      headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json" },
      body: JSON.stringify({
        message: {
          token: message.token,
          data: message.data,
          android: {
            // High priority wakes the app to show the notification right away.
            priority: "high",
            ...(message.collapseKey ? { collapse_key: message.collapseKey } : {}),
            ...(ttlSeconds !== undefined ? { ttl: `${ttlSeconds}s` } : {}),
          },
        },
      }),
      cache: "no-store",
    });
    if (response.ok) return { deviceId: message.deviceId, status: response.status };
    const body = (await response.json().catch(() => null)) as {
      error?: { status?: string; details?: Array<{ errorCode?: string }> };
    } | null;
    const reason =
      body?.error?.details?.find((detail) => detail.errorCode)?.errorCode ?? body?.error?.status;
    return { deviceId: message.deviceId, status: response.status, reason };
  } catch (error) {
    return { deviceId: message.deviceId, status: 0, reason: error instanceof Error ? error.message : "request failed" };
  }
}

/** Sends the messages; never throws for a single failed push. */
export async function sendFcm(messages: FcmMessage[]): Promise<FcmResult[]> {
  if (messages.length === 0) return [];
  const fcm = config();
  if (!fcm) throw new Error("FCM is not configured.");
  const bearer = await accessToken(fcm);
  const now = Date.now();
  const results: FcmResult[] = [];
  for (let start = 0; start < messages.length; start += CONCURRENCY) {
    const chunk = messages.slice(start, start + CONCURRENCY);
    results.push(...(await Promise.all(chunk.map((message) => sendOne(fcm, bearer, message, now)))));
  }
  return results;
}
