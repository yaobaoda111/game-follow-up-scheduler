import { pathToFileURL } from "node:url";
import { createInfraiClient } from "./infrai.js";

export function followUpTime(hours: number, now = new Date()): Date {
  if (!Number.isFinite(hours) || hours <= 0) throw new Error("hours must be a positive number");
  return new Date(now.getTime() + hours * 60 * 60 * 1_000);
}

async function main() {
  const [hoursText, task] = process.argv.slice(2);
  const apiKey = process.env.INFRAI_API_KEY;
  if (!apiKey) throw new Error("Set INFRAI_API_KEY");
  if (!hoursText || !task) {
    throw new Error("Usage: npm run schedule -- <hours> <follow-up-webhook-url>");
  }

  const target = followUpTime(Number(hoursText));
  const infrai = createInfraiClient(apiKey);
  const job = await infrai.cron.create(target.toISOString(), task);
  console.log(JSON.stringify({ job_id: job.job_id, scheduled_for: target.toISOString() }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
