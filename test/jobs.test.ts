import { api, internal } from "#src/component/_generated/api.ts";
import { componentTest, faked, stubFetch, tick } from "./helpers.js";
import { describe, expect, it, vi } from "vitest";

const ONE_REQUEST = 1;
const ALL_ATTEMPTS = 5;
const PAGE = { cursor: null, numItems: 10 };
const EVENT = {
  data: { id: "1" },
  id: "7",
  monitorId: "10",
  monitorType: "account",
  occurredAt: "2026-10-28T19:00:00.000Z",
  type: "tweet.new",
};
const LATER = {
  data: { id: "2" },
  id: "9",
  monitorId: "10",
  monitorType: "account",
  occurredAt: "2026-10-28T20:00:00.000Z",
  type: "tweet.new",
};
const UNDATED = {
  data: { id: "1" },
  id: "8",
  monitorId: "10",
  monitorType: "account",
  occurredAt: "soon",
  type: "tweet.new",
};
const EXTRACTION = {
  id: "1",
  pollAfterMs: 1000,
  status: "pending",
  statusUrl: "https://xquik.com/api/v1/extractions/1",
  toolType: "reply_extractor",
  waitUrl: "https://xquik.com/api/v1/extractions/1/wait",
};
const WRITE = { args: { targetTweetId: "1", toolType: "reply_extractor" }, operation: "createExtraction" };
const CALLER_KEY = "launch-1";
const KEYED_ARGS = { idempotencyKey: CALLER_KEY, targetTweetId: "1", toolType: "reply_extractor" };

interface Job {
  readonly args: Readonly<Record<string, string>>;
  readonly everyMs?: number;
  readonly operation: string;
}

async function keysSent(job: Job): Promise<{ jobId: string; keys: (string | null)[] }> {
  const convex = componentTest();
  const answer = vi
    .fn<() => Response>(() => Response.json(EXTRACTION))
    .mockReturnValueOnce(Response.json({ error: "busy" }, { status: 503 }));
  const recorded = stubFetch(answer);
  const jobId = await faked(async () => {
    const id = await convex.mutation(api.jobs.enqueue, job);
    await tick(convex);
    await tick(convex);
    await tick(convex);
    await tick(convex);
    return id;
  });
  return { jobId, keys: recorded.map(({ headers }) => headers.get("idempotency-key")) };
}

describe("job runs", () => {
  it("runs a scheduled read once and keeps its result", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const job = await faked(async () => {
      const convex = componentTest();
      stubFetch(() => Response.json({ extra: 1, id: "44196397", name: "Elon Musk", username: "elonmusk" }));
      const jobId = await convex.mutation(api.jobs.enqueue, { args: { id: "elonmusk" }, operation: "getUser" });
      vi.runAllTimers();
      await convex.finishInProgressScheduledFunctions();
      return await convex.query(api.jobs.get, { jobId });
    });

    expect(job).toMatchObject({
      attempts: 0,
      result: { id: "44196397", name: "Elon Musk", username: "elonmusk" },
      runs: 1,
      status: "succeeded",
    });
  });

  it("retries a failed read with backoff, then gives up", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const recorded = stubFetch(() => Response.json({ error: "busy" }, { status: 503 }));
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, { args: { id: "elonmusk" }, operation: "getUser" });
      await convex.finishAllScheduledFunctions(() => {
        vi.runAllTimers();
      });
      return id;
    });

    expect(recorded).toHaveLength(ALL_ATTEMPTS);
    await expect(convex.query(api.jobs.get, { jobId })).resolves.toMatchObject({
      error: { status: 503 },
      runs: 1,
      status: "failed",
    });
  });
});

describe("job results", () => {
  it("fails a job at once when its answer breaks the result schema", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const recorded = stubFetch(() => Response.json({ id: "11348282", name: 5, username: "NASA" }));
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, { args: { id: "NASA" }, operation: "getUser" });
      await convex.finishAllScheduledFunctions(() => {
        vi.runAllTimers();
      });
      return id;
    });

    expect(recorded).toHaveLength(ONE_REQUEST);
    await expect(convex.query(api.jobs.get, { jobId })).resolves.toMatchObject({
      error: {
        error: "unexpected_result",
        message: "Xquik answered getUser with a result its schema does not allow.",
        status: 502,
      },
      status: "failed",
    });
  });

  it("stores pulled events only from listEvents", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const event = { data: null, id: "7", occurredAt: "2026-10-28T19:00:00.000Z", type: "tweet.new" };
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, { args: { id: "elonmusk" }, operation: "getUser" });
      await convex.mutation(internal.jobs.finish, { jobId: id, outcome: { ok: true, result: { events: [event] } } });
      return id;
    });

    await expect(convex.query(api.jobs.get, { jobId })).resolves.toMatchObject({ status: "succeeded" });

    const page = await convex.query(api.events.list, { paginationOpts: PAGE });

    expect(page.page).toStrictEqual([]);
  });
});

describe("repeating jobs", () => {
  it("repeats a pull and stores the events it reads once", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    stubFetch(() => Response.json({ events: [EVENT, EVENT, UNDATED, LATER], hasMore: false }));
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, { args: {}, everyMs: 60_000, operation: "listEvents" });
      await tick(convex);
      await tick(convex);
      return id;
    });

    await expect(convex.query(api.jobs.get, { jobId })).resolves.toMatchObject({ runs: 2, status: "scheduled" });

    const page = await convex.query(api.events.list, { paginationOpts: PAGE });

    expect(page.page.map((row) => row.streamEventId)).toStrictEqual(["9", "7"]);

    await convex.mutation(api.jobs.cancel, { jobId });

    await expect(convex.query(api.jobs.get, { jobId })).resolves.toMatchObject({ status: "canceled" });
    await expect(convex.mutation(api.jobs.cancel, { jobId })).resolves.toBeNull();
  });
});

describe("idempotency keys", () => {
  it("retries a write with the same Idempotency-Key", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const answer = vi
      .fn<() => Response>()
      .mockReturnValueOnce(Response.json({ error: "busy" }, { status: 503 }))
      .mockReturnValueOnce(Response.json(EXTRACTION));
    const recorded = stubFetch(answer);
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, WRITE);
      await convex.finishAllScheduledFunctions(() => {
        vi.runAllTimers();
      });
      return id;
    });

    expect(recorded.map(({ headers }) => headers.get("idempotency-key"))).toStrictEqual([`${jobId}-0`, `${jobId}-0`]);

    const settled = await convex.query(api.jobs.get, { jobId });

    expect(settled).toMatchObject({ attempts: 0, runs: 1, status: "succeeded" });
    expect(settled).not.toHaveProperty("error");
    expect(settled).not.toHaveProperty("scheduledId");
  });

  it("fills the Idempotency-Key of a write so its retries stay safe", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const recorded = stubFetch(() => Response.json({ id: "1" }));
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, {
        args: WRITE.args,
        delayMs: 1000,
        operation: WRITE.operation,
      });
      vi.runAllTimers();
      await convex.finishInProgressScheduledFunctions();
      return id;
    });

    expect(recorded.map(({ headers }) => headers.get("idempotency-key"))).toStrictEqual([`${jobId}-0`]);
  });
});

describe("idempotency keys the caller passes", () => {
  it("gives way to a new key on each run of a repeating job", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const { jobId, keys } = await keysSent({ args: KEYED_ARGS, everyMs: 60_000, operation: WRITE.operation });

    expect(keys).toStrictEqual([`${jobId}-0`, `${jobId}-0`, `${jobId}-1`, `${jobId}-2`]);
  });

  it("stays on a one-off job and its retry", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const { keys } = await keysSent({ args: KEYED_ARGS, operation: WRITE.operation });

    expect(keys).toStrictEqual([CALLER_KEY, CALLER_KEY]);
  });
});
