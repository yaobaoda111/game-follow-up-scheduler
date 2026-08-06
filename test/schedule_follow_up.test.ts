import assert from "node:assert/strict";
import test from "node:test";
import { createInfraiClient } from "../src/infrai.js";
import { followUpTime } from "../src/schedule_follow_up.js";

test("builds the one-time follow-up timestamp without dropping seconds", () => {
  const now = new Date("2026-08-04T10:15:37.123Z");
  const target = followUpTime(6, now);

  assert.equal(target.toISOString(), "2026-08-04T16:15:37.123Z");
});

test("creates a one-time cron using the exact run_at timestamp", async () => {
  let requestBody: unknown;
  const fetcher: typeof fetch = async (_input, init) => {
    requestBody = JSON.parse(String(init?.body));
    return new Response(JSON.stringify({ ok: true, data: { job_id: "cron_123" } }));
  };

  const infrai = createInfraiClient("test-key", fetcher);
  await infrai.cron.create("2026-08-04T16:15:37.123Z", "https://example.com/task");

  assert.deepEqual(requestBody, {
    run_at: "2026-08-04T16:15:37.123Z",
    task: "https://example.com/task"
  });
});
