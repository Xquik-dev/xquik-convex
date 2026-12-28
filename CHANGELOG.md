# Changelog

## 0.2.2

Released 2026-12-28.

- Generate a distinct per-run `idempotencyKey` of `<jobId>-<run>` for each run of a repeating job with `everyMs` set. Retries of the same run reuse that key, and one-off jobs keep a caller-supplied key.
- Make `idempotencyKey` optional in `Xquik.schedule` and export the new `ScheduleArgs` type.
- **Upgrade note.** Existing repeating write jobs that passed a fixed `idempotencyKey` used to replay their first result on later runs. After you upgrade to `0.2.2`, those jobs execute and bill on every interval.
- Thanks to Saurav Krrish for reporting the recurring-job `idempotencyKey` issue.

## 0.2.1

- Mark the package free of side effects, so build tools can drop unused code.
- Fix the Convex Component badge link in the README.
- Pin `minimatch` 11.0.4 to close GHSA-g3hv-75wg-m249.

## 0.2.0

- Type each operation's result & check it with a validator from `openapi.json`. Export `OperationResult`.
- Fail a job without a retry when its result breaks the result schema.
- Throw `missing_api_key` from every public component function until the deployment sets `XQUIK_API_KEY`.
- Breaking. `webhooks.list` takes `paginationOpts` and returns a page from the newest endpoint, as `events.list` and `jobs.list` do.
- Add the `default` target `dist/component/_generated/component.js` to both `_generated/component` exports.
- Document the methods of the `Xquik` client class.
- Mark the README part that the Convex components directory shows.
- Breaking. The package is now `xquik-convex`. Install it and change each `convex-xquik` import.

## 0.1.0

- Add the Xquik Convex component with 1 typed action for each of the 190 public operations.
- Add the webhook receiver. It checks each signature, refuses replayed nonces & stores each event once.
- Add live, paginated event queries and durable jobs with retries, schedule keys & repeats.
- Add the `Xquik` client class, the `convex-xquik/test` helper & the example app.
