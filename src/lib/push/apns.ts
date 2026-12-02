import { createPrivateKey, sign, type KeyObject } from "crypto";
import http2 from "http2";
import type { PushEnvironment } from "./devices";

/**
 * Apple Push Notification service over HTTP/2 with token (.p8 key) auth.
 * Env: APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY (the .p8 file's contents; `\n` escapes are fine),
 * APNS_BUNDLE_ID (defaults to the iPhone app's).
 */

const DEFAULT_BUNDLE_ID = "com.fassko.latviaweather.com";
const HOSTS: Record<PushEnvironment, string> = {
  production: "https://api.push.apple.com",
  sandbox: "https://api.sandbox.push.apple.com",
};
/** Apple wants a token refreshed at most every 20 minutes and at least every hour. */
const TOKEN_LIFETIME_MS = 40 * 60 * 1000;
const CONCURRENCY = 50;

interface ApnsConfig {
  keyId: string;
  teamId: string;
  key: KeyObject;
  bundleId: string;
}

export interface ApnsNotification {
  deviceId: string;
  token: string;
  environment: PushEnvironment;
  payload: Record<string, unknown>;
  collapseId?: string;
  /** When Apple stops trying to deliver it. */
  expiresAt?: Date;
}

export interface ApnsResult {
  deviceId: string;
  status: number;
  reason?: string;
}

let cachedConfig: ApnsConfig | null | undefined;
let cachedToken: { value: string; createdAt: number } | null = null;

function config(): ApnsConfig | null {
  if (cachedConfig !== undefined) return cachedConfig;
  const keyId = process.env.APNS_KEY_ID;
  const teamId = process.env.APNS_TEAM_ID;
  const pem = process.env.APNS_PRIVATE_KEY?.replace(/\\n/g, "\n");
  cachedConfig =
    keyId && teamId && pem
      ? {
          keyId,
          teamId,
          key: createPrivateKey(pem),
          bundleId: process.env.APNS_BUNDLE_ID ?? DEFAULT_BUNDLE_ID,
        }
      : null;
  return cachedConfig;
}

export function isApnsConfigured(): boolean {
  return config() !== null;
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString("base64url");
}

function providerToken(apns: ApnsConfig, now = Date.now()): string {
  if (cachedToken && now - cachedToken.createdAt < TOKEN_LIFETIME_MS) return cachedToken.value;
  const header = base64url(JSON.stringify({ alg: "ES256", kid: apns.keyId }));
  const claims = base64url(JSON.stringify({ iss: apns.teamId, iat: Math.floor(now / 1000) }));
  const signature = sign("sha256", Buffer.from(`${header}.${claims}`), {
    key: apns.key,
    dsaEncoding: "ieee-p1363",
  });
  cachedToken = { value: `${header}.${claims}.${base64url(signature)}`, createdAt: now };
  return cachedToken.value;
}

/** The token is gone for good: the app was deleted or the token belongs to another app or environment. */
export function isUnregistered(result: ApnsResult): boolean {
  return (
    result.status === 410 ||
    (result.status === 400 &&
      (result.reason === "BadDeviceToken" || result.reason === "DeviceTokenNotForTopic"))
  );
}

function sendOne(
  session: http2.ClientHttp2Session,
  apns: ApnsConfig,
  notification: ApnsNotification,
): Promise<ApnsResult> {
  return new Promise((resolve) => {
    const headers: http2.OutgoingHttpHeaders = {
      ":method": "POST",
      ":path": `/3/device/${notification.token}`,
      authorization: `bearer ${providerToken(apns)}`,
      "apns-topic": apns.bundleId,
      "apns-push-type": "alert",
      "apns-priority": "10",
    };
    if (notification.collapseId) headers["apns-collapse-id"] = notification.collapseId;
    if (notification.expiresAt) {
      headers["apns-expiration"] = String(Math.floor(notification.expiresAt.getTime() / 1000));
    }

    const request = session.request(headers);
    let status = 0;
    let body = "";
    request.setEncoding("utf8");
    request.setTimeout(10_000, () => request.close(http2.constants.NGHTTP2_CANCEL));
    request.on("response", (responseHeaders) => {
      status = Number(responseHeaders[":status"] ?? 0);
    });
    request.on("data", (chunk: string) => {
      body += chunk;
    });
    const finish = (reason?: string) => {
      if (!reason && body) {
        try {
          reason = (JSON.parse(body) as { reason?: string }).reason;
        } catch {
          reason = body;
        }
      }
      resolve({ deviceId: notification.deviceId, status, reason });
    };
    request.on("end", () => finish());
    request.on("error", (error) => finish(error.message));
    request.end(JSON.stringify(notification.payload));
  });
}

/** Sends the notifications, one HTTP/2 connection per APNs environment. Never throws for a single failed push. */
export async function sendApns(notifications: ApnsNotification[]): Promise<ApnsResult[]> {
  const apns = config();
  if (!apns) throw new Error("APNs is not configured.");
  const results: ApnsResult[] = [];

  for (const environment of Object.keys(HOSTS) as PushEnvironment[]) {
    const batch = notifications.filter((item) => item.environment === environment);
    if (batch.length === 0) continue;
    const session = http2.connect(HOSTS[environment]);
    session.on("error", () => {});
    try {
      for (let start = 0; start < batch.length; start += CONCURRENCY) {
        const chunk = batch.slice(start, start + CONCURRENCY);
        results.push(...(await Promise.all(chunk.map((item) => sendOne(session, apns, item)))));
      }
    } finally {
      session.close();
    }
  }
  return results;
}
