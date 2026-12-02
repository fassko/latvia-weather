/** Minimal Upstash Redis REST client (the same `KV_*` / `UPSTASH_*` variables the chat rate limit reads). */

export type RedisCommand = (string | number)[];

export function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

/** Runs the commands in one round trip and returns each command's result; throws when one of them failed. */
export async function redisPipeline(commands: RedisCommand[]): Promise<unknown[]> {
  if (commands.length === 0) return [];
  const config = getRedisConfig();
  if (!config) throw new Error("Redis is not configured.");

  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Redis request failed with ${response.status}.`);
  }

  const data = (await response.json()) as Array<{ result?: unknown; error?: string }>;
  const failed = data.find((item) => item.error);
  if (failed) throw new Error(`Redis command failed: ${failed.error}`);
  return data.map((item) => item.result);
}
