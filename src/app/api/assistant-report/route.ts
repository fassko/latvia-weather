import { z } from "zod";
import { checkChatRateLimit } from "@/lib/rate-limit";

const reportSchema = z.object({
  messageId: z.string().min(1).max(100),
  text: z.string().min(1).max(4000),
  locationId: z.string().max(16),
  locale: z.enum(["en", "lv", "ru"]),
});

/** Stores in-app assistant reports for review in the project's Redis database. */
export async function POST(request: Request): Promise<Response> {
  if (Number(request.headers.get("content-length") ?? 0) > 6000) {
    return Response.json({ error: "Report is too large" }, { status: 413 });
  }
  const parsed = reportSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid report" }, { status: 400 });

  const limit = await checkChatRateLimit(request);
  if (!limit.allowed) {
    return Response.json({ error: "Too many reports" }, { status: 429, headers: limit.headers });
  }

  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return Response.json({ error: "Reporting unavailable" }, { status: 503 });

  const now = Date.now();
  const report = JSON.stringify({ ...parsed.data, reportedAt: new Date(now).toISOString() });
  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify([
      ["ZADD", "assistant:reports", now, report],
      ["ZREMRANGEBYSCORE", "assistant:reports", "-inf", now - 90 * 24 * 60 * 60 * 1000],
      ["EXPIRE", "assistant:reports", 90 * 24 * 60 * 60],
    ]),
    cache: "no-store",
  });
  if (!response.ok) return Response.json({ error: "Reporting unavailable" }, { status: 503 });
  const result = (await response.json()) as Array<{ error?: string }>;
  if (result.some((command) => command.error)) {
    return Response.json({ error: "Reporting unavailable" }, { status: 503 });
  }

  return Response.json({ received: true }, { headers: limit.headers });
}
