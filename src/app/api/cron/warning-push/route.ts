import { NextResponse } from "next/server";
import { runWarningPush } from "@/lib/push/warning-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Vercel cron (see vercel.json): pushes newly issued LVĢMC warnings to the devices watching the places they cover. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await runWarningPush();
    if (summary.fresh.length > 0) console.info("Warning push", summary);
    return NextResponse.json(summary);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Warning push failed";
    console.error("Warning push failed", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
