import { createHash } from "node:crypto";

const BASE_URL = "https://api.infrai.cc";

type Envelope<T> = {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string; hint?: string } | string;
  metadata?: unknown;
};

export type CronJob = { job_id: string };

const sleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function retryDelay(response: Response, attempt: number): number {
  const header = response.headers.get("retry-after");
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds)) return Math.max(0, seconds * 1_000);

    const dateDelay = Date.parse(header) - Date.now();
    if (Number.isFinite(dateDelay)) return Math.max(0, dateDelay);
  }
  return 500 * 2 ** attempt;
}

export function createInfraiClient(apiKey: string, fetcher: typeof fetch = fetch) {
  async function createCron(run_at: string, task: string): Promise<CronJob> {
    const body = JSON.stringify({ run_at, task });
    const idempotencyKey = createHash("sha256").update(body).digest("hex");

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await fetcher(`${BASE_URL}/v1/cron/create`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": idempotencyKey
        },
        body
      });

      if (response.status === 429 && attempt < 4) {
        await sleep(retryDelay(response, attempt));
        continue;
      }

      const envelope = (await response.json()) as Envelope<CronJob>;
      if (!envelope.ok) {
        const detail = typeof envelope.error === "string"
          ? envelope.error
          : envelope.error?.message ?? envelope.error?.hint ?? envelope.error?.code;
        throw new Error(detail ?? `Infrai request failed with HTTP ${response.status}`);
      }
      if (!envelope.data?.job_id) throw new Error("Infrai response did not include job_id");
      return envelope.data;
    }

    throw new Error("Retry budget exhausted");
  }

  return {
    cron: { create: createCron }
  };
}
