import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/assistant-report/route.ts";

const originalFetch = globalThis.fetch;
const originalUrl = process.env.KV_REST_API_URL;
const originalToken = process.env.KV_REST_API_TOKEN;

after(() => {
  globalThis.fetch = originalFetch;
  if (originalUrl === undefined) delete process.env.KV_REST_API_URL;
  else process.env.KV_REST_API_URL = originalUrl;
  if (originalToken === undefined) delete process.env.KV_REST_API_TOKEN;
  else process.env.KV_REST_API_TOKEN = originalToken;
});

describe("assistant reports", () => {
  it("rejects malformed reports", async () => {
    const response = await POST(new Request("https://latvia-weather.test/api/assistant-report", {
      method: "POST",
      body: JSON.stringify({ text: "" }),
    }));
    assert.equal(response.status, 400);
  });

  it("stores a reported answer with a 90-day retention command", async () => {
    process.env.KV_REST_API_URL = "https://redis.test";
    process.env.KV_REST_API_TOKEN = "test-token";
    const pipelines: Array<Array<Array<string | number>>> = [];
    globalThis.fetch = async (_input, init) => {
      const commands = JSON.parse(String(init?.body)) as Array<Array<string | number>>;
      pipelines.push(commands);
      const results = commands.map(() => ({ result: 1 }));
      return new Response(JSON.stringify(results), { status: 200 });
    };

    const response = await POST(new Request("https://latvia-weather.test/api/assistant-report", {
      method: "POST",
      headers: { "x-forwarded-for": "192.0.2.204" },
      body: JSON.stringify({
        messageId: "answer-1",
        text: "An answer to review",
        locationId: "P269",
        locale: "en",
      }),
    }));

    assert.equal(response.status, 200);
    const reportPipeline = pipelines.find((commands) => commands.some((command) => command[0] === "ZADD"));
    assert.ok(reportPipeline);
    assert.equal(reportPipeline[0][1], "assistant:reports");
    assert.match(String(reportPipeline[0][3]), /An answer to review/);
    assert.deepEqual(reportPipeline[2], ["EXPIRE", "assistant:reports", 90 * 24 * 60 * 60]);
  });
});
