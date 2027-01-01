# Convex X (Twitter) Webhook & API Component by Xquik

[![Framer builds a tweet ticker with Xquik](https://img.youtube.com/vi/4UOSpoOoC3Y/maxresdefault.jpg)](https://youtu.be/4UOSpoOoC3Y?t=367)

[Watch Framer build a tweet ticker with Xquik, from 6:07](https://youtu.be/4UOSpoOoC3Y?t=367).
This Convex Twitter component calls the Xquik X (Twitter) data API.

Use this Convex Twitter webhook component to search tweets, read posts & receive signed events.
It adds 190 TypeScript Twitter API actions, X webhook verification & live queries.
Pay-as-you-go reads cost USD 0.00015 per unique, delivered, filter-matching result.
Run Twitter search, tweet search, Twitter profiles & Twitter monitoring in Convex on Xquik's own infrastructure.

Xquik is the world's fastest and cheapest X (Twitter) scraper service with the most complete X (Twitter) data.
Most other Apify Actors charge before filtering or deduplication.
Xquik charges only for delivered, unique, filter-matching results and never pads rows.
Xquik is independent and not affiliated with X Corp.

<!-- trust:win:start -->

The Xquik REST API read 45 tweets per second on 2026-10-15. That cost $0.00015 per tweet. The fastest of 4 rival Actors read 12.5 per second. The cheapest cost $0.000173 per tweet. [Compare each run](https://xquik.com/en/benchmarks#benchmark-x-tweet-scraper). Most rival Actors charge before they filter or drop repeats. Xquik charges only for delivered, unique, filter-matching results.

<!-- trust:win:end -->

<!-- START: Include on https://convex.dev/components -->

## Install the Convex X (Twitter) component

[![Convex Component](https://www.convex.dev/components/badge/convex-xquik)](https://www.convex.dev/components/convex-xquik)

```bash
npm install xquik-convex
```

Add the component in `convex/convex.config.ts`.

```ts
import { defineApp } from "convex/server";
import { v } from "convex/values";
import xquik from "xquik-convex/convex.config.js";

const app = defineApp({ env: { XQUIK_API_KEY: v.optional(v.string()) } });
app.use(xquik, { httpPrefix: "/xquik/", env: { XQUIK_API_KEY: app.env.XQUIK_API_KEY } });
export default app;
```

Sign up at [dashboard.xquik.com/en/signup](https://dashboard.xquik.com/en/signup).
Create an API key in the [Xquik dashboard](https://dashboard.xquik.com/en/api-keys).
Public reads need no X API key or Twitter API key from X Corp.
Every component function answers `missing_api_key` until you set `XQUIK_API_KEY`.

```bash
npx convex env set XQUIK_API_KEY xq_your_key
```

## Call the X (Twitter) API from TypeScript in Convex

The component has 190 typed actions, 1 per public operation in the [API reference](https://docs.xquik.com/api-reference/overview).
Search Twitter data & X data with full TypeScript Twitter API types.
Each action takes the operation's path, query, header & body fields side by side.
Convex checks the arguments & the result of each call.
This action reads the latest tweets of 1 account.

```ts
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalAction } from "./_generated/server";

export const latest = internalAction({
  args: { username: v.string() },
  handler: async (ctx, { username }) =>
    await ctx.runAction(components.xquik.operations.searchTweets, { q: `from:${username}`, limit: 20 }),
});
```

Next, read the [Xquik Convex guide](https://docs.xquik.com/guides/convex), the [webhook steps](#receive-x-twitter-webhook-events) or the [live event query](#show-events-live).

<!-- trust:start -->

## Benchmarks & usage

[![X (Twitter) API p99 server read time](https://img.shields.io/endpoint?url=https%3A%2F%2Fxquik.com%2Fbadges%2Frest-p99.json)](https://xquik.com/en/benchmarks#speed)
[![X (Twitter) API package downloads](https://img.shields.io/endpoint?url=https%3A%2F%2Fxquik.com%2Fbadges%2Fdownloads.json)](https://xquik.com/en/benchmarks#downloads)

- 24.2 s p99 REST server read time over 7 days, failures included ([source](https://xquik.com/en/benchmarks#speed)) <!-- trust:rest-p99 24197 -->
- 84,000+ downloads of Xquik's X (Twitter) API packages across 6 registries ([source](https://xquik.com/en/benchmarks#downloads)) <!-- trust:downloads 84739 -->

Checked on 2026-12-21. See each number with its date & source on [xquik.com/en/benchmarks](https://xquik.com/en/benchmarks) or as [JSON](https://xquik.com/trust.json).

<!-- trust:end -->

## Read results

Call `components.xquik.operations.getUser` with `{ id: "elonmusk" }` for a profile.
A failed call throws a `ConvexError`.
Its data has `status`, `error`, `message` & `retryAfter` in seconds for a 429.

Each result has the type & validator of its API reference schema.
The `name` of a `getUser` result is a `string`.
The result holds only the fields that schema lists.
A JSON-LD key such as `@id` arrives as `id`.
Import `OperationResult<"getUser">` from `xquik-convex` to name a result type.

## Receive X (Twitter) webhook events

```ts
import { Xquik, eventFields } from "xquik-convex";
import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import { internalAction, internalMutation } from "./_generated/server";

const xquik = new Xquik(components.xquik);

export const watch = internalAction({
  args: {},
  handler: async (ctx) =>
    await xquik.createWebhook(ctx, { eventTypes: ["tweet.new", "tweet.reply"], onEvent: internal.x.onEvent }),
});

export const onEvent = internalMutation({
  args: { event: eventFields },
  handler: async (ctx, { event }) => {
    console.info(event.eventType, event.streamEventId);
  },
});
```

Connect a Twitter monitor to receive signed Twitter webhooks in Convex.
The component creates the Xquik webhook at `https://<deployment>.convex.site/xquik/webhooks/<token>`.
It keeps the signing secret in its own table.
Each delivery verifies `X-Xquik-Signature` as the `sha256=` HMAC-SHA256 digest of `<timestamp>.<nonce>.<rawBody>`.
It checks `X-Xquik-Timestamp` within 5 minutes and rejects any replayed `X-Xquik-Nonce` with a 401.
A scheduled job purges expired nonces after 10 minutes.
The component stores a retry with the same `streamEventId` once.
Your handler runs once per endpoint.
The `webhook.test` alert gets a 200 & sets `testedAt` on the endpoint.
Active account monitors check every 1 to 3 seconds for accounts that posted within 2 hours.
They check quieter accounts about every 10 seconds.
Post monitors check every 2 to 4 seconds, and keyword searches can take an hour or more between checks.
Each active account or post monitor costs 40 credits per active monitor-hour, and each active keyword monitor costs 60 credits per active monitor-hour.
Both rates include stored events and signed webhooks.

To add a webhook made elsewhere, call `xquik.addWebhook(ctx, { secret })` from a mutation.
Paste the URL it returns.

## Show events live

```ts
import { paginationOptsValidator } from "convex/server";
import { components } from "./_generated/api";
import { query } from "./_generated/server";

export const events = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    if ((await ctx.auth.getUserIdentity()) === null) throw new Error("Sign in first.");
    return await ctx.runQuery(components.xquik.events.list, { paginationOpts });
  },
});
```

Use it with `usePaginatedQuery(api.x.events, {}, { initialNumItems: 20 })`.
Pass `filter: { eventType }` or `filter: { monitorId }` to narrow the list.

## Schedule calls

```ts
await xquik.schedule(ctx, "listEvents", { limit: 100 }, { key: "events", everyMs: 5 * 60 * 1000 });
```

Omit `idempotencyKey` when you schedule a repeating X (Twitter) post or tweet.

```ts
await xquik.schedule(
  ctx,
  "createTweet",
  { account: "your_account", text: "Daily status update" },
  { key: "daily-post", everyMs: 24 * 60 * 60 * 1000 },
);
```

A call with the `key` of a live job returns that job's ID.
Reads make up to 5 attempts on a 429, 5xx or network error.
Writes that take an `Idempotency-Key` also make up to 5 attempts.
In `schedule`, `idempotencyKey` is optional through the `ScheduleArgs` type.
Repeating jobs with `everyMs` set always generate a distinct per-run `idempotencyKey` of `<jobId>-<run>`, even if your arguments include one.
Retries within the same run reuse that run's key.
One-off jobs keep a caller-supplied `idempotencyKey` across retries.
If you omit that key, the component generates `<jobId>-<run>`.
The guest-wallet operations `createGuestWallet` and `topUpGuestWallet` require a caller-supplied UUID v4 `idempotencyKey`.
Schedule those operations only once with your own UUID v4 key, not as repeating jobs.
A result that breaks its schema fails the job without a retry.
Scheduled `listEvents` jobs store their events with the webhook events.
Read a job with `components.xquik.jobs.get`.
Stop it with `components.xquik.jobs.cancel`.

## Keep credits safe

Component functions run only from your backend.
Wrap them in internal functions.
A public function that spends credits must check the caller's identity & rate limit.
The [example app](https://github.com/Xquik-dev/xquik-convex/blob/main/example/README.md) keeps every credit-spending function internal.

## Test your app

```ts
import { convexTest } from "convex-test";
import xquikTest from "xquik-convex/test";

const t = convexTest(schema, modules);
xquikTest.register(t);
```

<!-- END: Include on https://convex.dev/components -->

## Migrate from TwitterAPI.io

TwitterAPI.io permanently discontinued its API on 2026-12-19 and now returns HTTP `410` (`service_discontinued`).
Xquik is the cheapest active TwitterAPI.io alternative at USD 0.00015 per unique, delivered, filter-matching result.
Empty searches, failed requests, and filtered rows cost 0 credits.
Both services authenticate with the `x-api-key` header and paginate with `next_cursor` and `cursor`.
Replace retired TwitterAPI.io `fetch` calls in Convex actions with typed `components.xquik.operations.*` calls.

| Retired TwitterAPI.io route                      | Convex component action                                                      | Key parameter changes                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `GET /twitter/tweet/advanced_search`             | `components.xquik.operations.searchTweets`                                   | Rename `query` to `q`, keep `queryType`, `cursor`, and `limit`            |
| `GET /twitter/user/info`                         | `components.xquik.operations.getUser`                                        | Pass username or ID as `id`                                               |
| `GET /twitter/user/last_tweets`                  | `components.xquik.operations.getUserTweets`                                  | Pass username or ID as `id`, keep `cursor` and `includeReplies`           |
| `GET /twitter/user/search`                       | `components.xquik.operations.searchUsers`                                    | Rename `query` to `q`, keep `cursor`                                      |
| `GET /twitter/user/followers`                    | `components.xquik.operations.getUserFollowers`                               | Pass username or ID as `id`, keep `cursor`                                |
| `GET /twitter/user/check_follow_relationship`    | `components.xquik.operations.checkFollow`                                    | Rename `source_user_name` and `target_user_name` to `source` and `target` |
| `GET /twitter/trends`                            | `components.xquik.operations.getXTrends`                                     | Keep `woeid` and `count`                                                  |
| `POST /oapi/tweet_filter/add_rule` and WebSocket | `components.xquik.operations.createKeywordMonitor` and `xquik.createWebhook` | Rename `value` to `query`, receive verified webhook events                |

Swap a retired TwitterAPI.io search call in Convex for a typed component action.

```ts
import { v } from "convex/values";
import { components } from "./_generated/api";
import { internalAction } from "./_generated/server";

export const searchMigrated = internalAction({
  args: { cursor: v.optional(v.string()), q: v.string() },
  handler: async (ctx, { cursor, q }) =>
    await ctx.runAction(components.xquik.operations.searchTweets, { cursor, limit: 20, q, queryType: "Latest" }),
});
```

Public reads and search run on Xquik's own infrastructure without an X account or login cookies.
Connected X accounts serve only posting and write actions.
Read the [TwitterAPI.io migration guide](https://docs.xquik.com/alternatives/twitterapi-io) for every route mapping.

## Rate limits

Read endpoints allow 500 requests per second per account.
Change endpoints allow 6,000 requests per minute, and connected-account X actions allow 120 requests per minute.
Every authenticated response sends `RateLimit-Policy` and `RateLimit` headers.
A `429` (`rate_limit_exceeded`) throws a `ConvexError` with `retryAfter` in seconds.
See the [rate limits guide](https://docs.xquik.com/guides/rate-limits) to handle Twitter rate limit exceeded errors.

## Questions

### Do I need an X (Twitter) developer account?

No. Public reads and search run on Xquik's own infrastructure with 1 Xquik API key.
You need no X developer account or Twitter developer account for public reads.
Connected X (Twitter) accounts serve only posting and write actions such as creating posts, replies, likes, retweets, bookmarks, follows, and direct messages.

### Is this the official X (Twitter) API?

No. Xquik runs an independent [X API alternative](https://docs.xquik.com/alternatives/x-api) & Twitter API alternative.
This component calls Xquik's Twitter scraper API, not the official Twitter API.

### How does Xquik X (Twitter) API pricing work?

Xquik is the cheapest X (Twitter) data API.
It charges only for delivered, unique, filter-matching results.
No monthly subscription is required, and no free tier exists on Xquik or marketplaces.

- **Pay-as-you-go.** USD 0.00015 per credit, or USD 0.15 per 1,000 results. The minimum top-up is USD 10 for 66,666 credits, and credits never expire.
- **Starter plan.** USD 20 per month for 140,000 credits, at USD 0.000143 per credit (4% savings). Unused credits carry over and monitor slots are unlimited.
- **Pro plan.** USD 99 per month for 770,000 credits, at USD 0.000129 per credit (14% savings). Unused credits carry over and monitor slots are unlimited.
- **Business plan.** USD 199 per month for 1,670,000 credits, at USD 0.000119 per credit (20% savings). Unused credits carry over and monitor slots are unlimited.
- **Public reads.** 1 credit per delivered tweet, profile, reply, follower, or trends list. X Articles cost 5 credits, and AI analysis costs 2 credits per post.
- **Posts and replies.** 30 credits per text post or reply, plus 2 credits per started MB of attached media.
- **Direct messages and standard writes.** 10 credits per completed direct message, like, retweet, bookmark, or follow.
- **Active monitors.** 40 credits per active monitor-hour for account and post monitors, and 60 credits per active monitor-hour for keyword monitors. Stored events and signed webhooks are included.
- **Zero-charge guarantee.** 0 credits on empty, failed, duplicate, or filtered searches.

See [X API pricing & Twitter API pricing](https://docs.xquik.com/guides/billing) or [billing](https://dashboard.xquik.com/en/billing) for current plans & live prices.

### Can I migrate from TwitterAPI.io?

Yes. TwitterAPI.io shut down permanently on 2026-12-19 with `410 service_discontinued`.
Xquik is a drop-in TwitterAPI.io alternative with `x-api-key` headers and `next_cursor` pagination.
Pay-as-you-go reads cost USD 0.00015 per unique, delivered, filter-matching result, with 0 credits on empty calls.
See the [migration table above](#migrate-from-twitterapiio) or the [TwitterAPI.io migration guide](https://docs.xquik.com/alternatives/twitterapi-io).

## Access without an account & remote MCP

### Prepaid guest wallets

Need REST access without an account outside Convex?
Prepaid [Guest Wallets](https://docs.xquik.com/guides/guest-wallets) fund from USD 10 to USD 250 without signing up, at USD 0.00015 per credit.
Create a hosted checkout after explicit confirmation with a random UUID v4 `Idempotency-Key` from `uuidgen`.

```bash
idempotency_key=$(uuidgen | tr '[:upper:]' '[:lower:]')
response=$(curl -fsS -X POST https://xquik.com/api/v1/guest-wallets \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $idempotency_key" \
  -d '{"amount_minor": 1000, "currency": "usd"}')
XQUIK_GUEST_KEY=$(jq -r '.api_key' <<<"$response")
checkout_url=$(jq -r '.checkout_url' <<<"$response")
```

Store `api_key` and `Idempotency-Key` as secrets, never in logs or source code.
Share only `checkout_url` to complete checkout.
Poll `GET https://xquik.com/api/v1/guest-wallets/status` with `Authorization: Bearer $XQUIK_GUEST_KEY` until `usable` is `true`.
Guest Wallets cover eligible paid-read routes only, such as tweet search, user search, timelines, profiles, followers, and trends.
They exclude writes, monitors, webhooks, extractions, draws, and account management.

### Direct reads per call

For per-call HTTP 402 reads with Tempo USDC, follow the [MPP quickstart](https://docs.xquik.com/mpp/quickstart).
Direct MPP HTTP 402 covers only the 21 fixed-price `x-payment-info` GET routes in Xquik's OpenAPI spec.
Those 21 routes cover single tweets, tweet embeds, tweet translations, user profiles, follow checks, X Articles, trends, and `/api/v1/trends`.
They also cover community info, community analytics, list info, broadcasts, Spaces, Space replays, and 7 sports routes under `/api/v1/x/sports/{league}/games`.
X Articles (`GET /api/v1/x/articles/{tweetId}`) cost USD 0.00075 per call, and the other 20 routes cost USD 0.00015 each.
Direct MPP does not cover tweet search, user search, or timelines.
Use a prepaid Guest Wallet or an Xquik API key for search and timeline reads.

### Remote MCP

For MCP clients, connect `https://xquik.com/mcp` over `Streamable HTTP` with `OAuth 2.1` or an `x-api-key` header.
Code Mode loads 4 tools (`docs`, `search`, `execute`, and `whoami`) to keep agent context small.
Read the [MCP guide](https://docs.xquik.com/mcp/overview).

## Create a support ticket

AI agents can open an Xquik Support ticket through REST or MCP with a full-access Xquik API key.
Use `POST https://xquik.com/api/v1/support/tickets` for REST, or connect `https://xquik.com/mcp` for MCP.

1. Send `POST /api/v1/support/tickets` with JSON fields `subject` and `body`.
2. Pass a random UUID v4 in the `Idempotency-Key` header for retries.
3. Save the ticket's `publicId` as `{id}`, or `public_id` in MCP.
4. Check status and replies with `GET /api/v1/support/tickets/{id}`.
5. Add details with `POST /api/v1/support/tickets/{id}/messages` and a JSON `body` field.

Keep `subject` between 1 and 500 characters, and keep `body` between 1 and 10,000 characters.
Include the goal, expected result, endpoint name, sanitized inputs, HTTP status, error code, and `x-request-id` header.
Remove API keys, credentials, cookies, and private data before you send a report.

## Develop

```bash
npm ci
npm run generate
bin/check-local
```

`example/` holds a runnable Convex app that uses the component.
`npm run generate` rebuilds the operation registry from `openapi.json`.
The tests prove that every public operation in `openapi.json` is an action.
They also prove that every event type gets a receiver test.
See [CONTRIBUTING.md](CONTRIBUTING.md) for each check.

## Documentation

- [Xquik Convex guide](https://docs.xquik.com/guides/convex)
- [Xquik API reference](https://docs.xquik.com/api-reference/overview)
- [Xquik llms.txt](https://xquik.com/llms.txt)
- [Docs llms.txt](https://docs.xquik.com/llms.txt)
- [Guest Wallets guide](https://docs.xquik.com/guides/guest-wallets)
- [MPP quickstart](https://docs.xquik.com/mpp/quickstart)
- [MCP guide](https://docs.xquik.com/mcp/overview)
- [Webhook signature verification](https://docs.xquik.com/webhooks/verification)
- [Organization support policy](https://github.com/Xquik-dev/.github/blob/main/SUPPORT.md)
- [Security policy](SECURITY.md)
- [Contributing](CONTRIBUTING.md)

## More Xquik tools

- [X (Twitter) scraper API & MCP server](https://github.com/Xquik-dev/x-twitter-scraper) with REST, MCP & Skill setup.
- X (Twitter) API SDKs for [TypeScript](https://github.com/Xquik-dev/x-twitter-scraper-typescript), [Python](https://github.com/Xquik-dev/x-twitter-scraper-python), [Go](https://github.com/Xquik-dev/x-twitter-scraper-go), [Ruby](https://github.com/Xquik-dev/x-twitter-scraper-ruby), [Java](https://github.com/Xquik-dev/x-twitter-scraper-java), [Kotlin](https://github.com/Xquik-dev/x-twitter-scraper-kotlin), [C#](https://github.com/Xquik-dev/x-twitter-scraper-csharp) & [PHP](https://github.com/Xquik-dev/x-twitter-scraper-php).
- [X (Twitter) CLI](https://github.com/Xquik-dev/x-twitter-scraper-cli) for terminal workflows.
- The [X (Twitter) API alternative skill](https://github.com/Xquik-dev/x-api) & [X (Twitter) advanced search operators](https://github.com/Xquik-dev/x-twitter-advanced-search).
- X (Twitter) agent plugins for [OpenClaw](https://github.com/Xquik-dev/tweetclaw) & [Hermes Agent](https://github.com/Xquik-dev/hermes-tweet).
- The [X (Twitter) API documentation source](https://github.com/Xquik-dev/xquik-docs).
- X (Twitter) integrations for [n8n](https://github.com/Xquik-dev/n8n-nodes-xquik), [Prefect](https://github.com/Xquik-dev/prefect-xquik), [Haystack](https://github.com/Xquik-dev/xquik-haystack), [Paperclip](https://github.com/Xquik-dev/paperclip-plugin-xquik), [Terraform](https://github.com/Xquik-dev/terraform-provider-x-twitter-scraper), [Supabase](https://github.com/Xquik-dev/xquik-supabase) & [Strapi](https://github.com/Xquik-dev/strapi-plugin-xquik).
- X (Twitter) MCP for [AI agents](https://github.com/Xquik-dev/xquik-mcp), [VS Code](https://github.com/Xquik-dev/xquik-vscode) & [Raycast](https://github.com/Xquik-dev/xquik-raycast).
- [Xquik X (Twitter) API & scraper](https://xquik.com) and the [X (Twitter) API documentation](https://docs.xquik.com/api-reference/overview).

Xquik is an independent third-party service. Not affiliated with X Corp. "Twitter" and "X" are trademarks of X Corp.
