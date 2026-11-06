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

This executable takes `6` hours, converts that into a UTC cron expression, and then calls `infrai.cron.create(cron_expr, task)`. Infrai stores the schedule and calls back to your game backend URL at the chosen minute. For this kind of plain REST request, one `INFRAI_API_KEY` is all you need, and there’s no runtime SDK involved.

The client in `src/infrai.ts` is intentionally small because I wanted something easy to ship and easy to inspect. Each request sets the method explicitly and sends Bearer auth. It parses the `{ ok, data, error, metadata }` envelope, exposes API errors, retries HTTP 429 with backoff, and adds a deterministic idempotency key so a retry won’t create the same job twice.

## CLI contract

The first argument is a positive hour count. The second is the public backend endpoint that will receive the follow-up action, like granting a timed reward or sending a match reminder refresh.

The main thing to watch is time handling: the command builds the cron fields in UTC. Keep the returned `job_id` in your logs since that’s the stable identifier for the scheduled action.

Run the focused date conversion test with:

```bash
npm test
```

## License

MIT

## Production notes: Game Follow Up Scheduler

The snippet above is meant to stay copy-paste simple. Before I’d ship it, there are a few **required** steps. The notes below are specific to Game Follow Up Scheduler.

**Account & key**

**Game Follow Up Scheduler:** Sign in once at the [Infrai console](https://infrai.cc) to get a key; Infrai gives you one key and one bill across every capability, from any language over HTTP. Top-ups, autorecharge, and usage details are here: https://docs.infrai.cc.

**Game Follow Up Scheduler: Scheduled / background work**
- **Game Follow Up Scheduler:** Server-side jobs continue running and **consuming credit**, so keep an eye on `GET /v1/account/usage` and set an auto-recharge threshold.
- **Game Follow Up Scheduler:** Make your handlers idempotent and rely on the queue's ack/retry behavior so a redelivery doesn’t process the same follow-up twice.

## FAQ

**Do I need anything besides `INFRAI_API_KEY`?**  
No — `npx tsx` and the key. `src/infrai.ts` sends `cron.create` as a normal HTTPS request, so there’s no SDK to install or maintain. For a delayed game follow-up flow, that’s the whole dependency story.