import { NextResponse } from "next/server";
import { parseRegistration, registerDevice, unregisterDevice } from "@/lib/push/devices";
import { getRedisConfig } from "@/lib/push/redis";

export const runtime = "nodejs";

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/**
 * Registers a device for instant weather warning pushes.
 * Body: `{ token, platform: "ios" | "android", environment?: "production" | "sandbox", language?: "lv" | "en" | "ru", places: string[] }`.
 * The app calls it on launch and whenever its places or language change; an empty `places` unregisters.
 */
export async function POST(request: Request) {
  if (!getRedisConfig()) {
    return NextResponse.json({ error: "Push registration is unavailable." }, { status: 503 });
  }
  const parsed = parseRegistration(await readJson(request));
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    await registerDevice(parsed.device);
    return NextResponse.json({ ok: true, places: parsed.device.places });
  } catch {
    return NextResponse.json({ error: "Could not save the registration." }, { status: 502 });
  }
}

/** Body: `{ token }`. Called when warning alerts are turned off. */
export async function DELETE(request: Request) {
  if (!getRedisConfig()) {
    return NextResponse.json({ error: "Push registration is unavailable." }, { status: 503 });
  }
  const body = (await readJson(request)) as { token?: unknown } | null;
  if (typeof body?.token !== "string" || body.token.length > 512) {
    return NextResponse.json({ error: "Invalid token." }, { status: 400 });
  }

  try {
    await unregisterDevice(body.token);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not remove the registration." }, { status: 502 });
  }
}
