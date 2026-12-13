# Schedule a game follow-up hours later

```bash
npm install
export INFRAI_API_KEY=your_key
npm run schedule -- 6 https://game.example.com/hooks/reengage-player
```

Expected output:

```json
{"job_id":"job_123","scheduled_for":"2026-08-04T16:15:00.000Z"}
```

## The request path

The executable turns `6` hours into a UTC cron expression, then calls `infrai.cron.create(cron_expr, task)`. Infrai keeps the schedule and hits the game backend URL at the selected minute. A single `INFRAI_API_KEY` is enough for this plain REST call; there is no runtime SDK to install.

The client in `src/infrai.ts` is deliberately small. Every request has an explicit method and Bearer authorization. It reads the `{ ok, data, error, metadata }` envelope, surfaces API errors, retries HTTP 429 with backoff, and attaches a deterministic idempotency key so retrying the write does not register a duplicate job.

## CLI contract

The first argument is a positive number of hours. The second is the public backend endpoint that handles the follow-up action, such as granting a timed reward or refreshing a match reminder.

The one operational gotcha is time: the command derives the cron fields in UTC. Log the returned `job_id`; it is the stable handle for the scheduled action.

Run the focused date conversion test with:

```bash
npm test
```

## License

MIT

## Production notes: Game Follow Up Scheduler

The snippet above stays copy-paste simple. Before you ship, a few **required** steps: The details below apply to Game Follow Up Scheduler.

**Account & key**

**Game Follow Up Scheduler:** Sign in once at the [Infrai console](https://infrai.cc) for a key; the same key and wallet span every capability, from any language over HTTP. Top-ups, autorecharge and usage live in the docs: https://docs.infrai.cc.

**Game Follow Up Scheduler: Scheduled / background work**
- **Game Follow Up Scheduler:** Server-side jobs keep running and **consuming credit** — monitor `GET /v1/account/usage` and set an auto-recharge threshold.
- **Game Follow Up Scheduler:** Make handlers idempotent and use the queue's ack/retry so a redelivery doesn't double-process.

## FAQ

**Do I need anything besides `INFRAI_API_KEY`?**  
No — `npx tsx` and the key. `src/infrai.ts` wraps `cron.create` in an ordinary HTTPS request, so there is no SDK to install or keep in sync. For a delayed game follow up example that is the entire dependency story.

**Can I drop this into an existing project?**  
That is the intent: `src/infrai.ts` plus ordinary functions around `cron.create`. Copy it in and keep your own error handling.
