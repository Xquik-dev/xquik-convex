# Convex X (Twitter) Example App

[![Framer builds a tweet ticker with Xquik](https://img.youtube.com/vi/4UOSpoOoC3Y/maxresdefault.jpg)](https://youtu.be/4UOSpoOoC3Y?t=367)

[Watch Framer build a tweet ticker with Xquik, from 6:07](https://youtu.be/4UOSpoOoC3Y?t=367).
This example calls the Xquik API through the component.

Use this Convex X (Twitter) example to test Xquik webhooks and profile reads.
It installs the component from this repository.

Xquik is the world's fastest and cheapest X Twitter scraper service with the most complete X data.
Most other Apify Actors charge before filtering or deduplication.
Xquik charges only for delivered, unique, filter-matching results and never pads rows.
Xquik is independent and not affiliated with X Corp.

## Run the example app

Create an API key in the [Xquik dashboard](https://dashboard.xquik.com/en/api-keys).
Public reads need only 1 Xquik API key.

```bash
npm ci
npx convex codegen --component-dir ./src/component
npx tsc --project tsconfig.build.json
npx convex dev
npx convex env set XQUIK_API_KEY xq_your_key
npx convex run example:profile '{"username": "NASA"}'
```

`example:pull` starts a repeating event pull.
`example:watch` creates a webhook that reaches the component's receiver.
`example:events` lists stored events for signed-in users.

Next, read the [component README](../README.md), [Convex guide](https://docs.xquik.com/guides/convex), [billing guide](https://docs.xquik.com/guides/billing) or [benchmarks](https://xquik.com/en/benchmarks).

Xquik is an independent third-party service. Not affiliated with X Corp. "Twitter" and "X" are trademarks of X Corp.
