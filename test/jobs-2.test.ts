import { api, internal } from "#src/component/_generated/api.ts";
import { componentTest, faked, stubFetch } from "./helpers.js";
import { describe, expect, it, vi } from "vitest";

const NO_DELAY_MS = 0;
const NO_REQUESTS = 0;
const THREE_JOBS = 3;
const FOUR_JOBS = 4;
const KEYED = { args: { id: "elonmusk" }, key: "profile", operation: "getUser" };
const STOPPED = {
  error: { message: "The job stopped before it finished, so this call replaced it." },
  status: "failed",
};

describe("job keys", () => {
  it("keeps 1 scheduled job per key and starts a new one after a cancel", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const first = await convex.mutation(api.jobs.enqueue, KEYED);

    await expect(
      convex.mutation(api.jobs.enqueue, { args: { id: "NASA" }, key: "profile", operation: "getUser" }),
    ).resolves.toBe(first);

    const other = await convex.mutation(api.jobs.enqueue, { args: { id: "NASA" }, key: "other", operation: "getUser" });
    await convex.mutation(api.jobs.cancel, { jobId: first });
    const next = await convex.mutation(api.jobs.enqueue, {
      args: { id: "NASA" },
      key: "profile",
      operation: "getUser",
    });

    expect(new Set([first, other, next]).size).toBe(THREE_JOBS);
  });

  it("returns the running job for its key", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const during: string[] = [];
    const first = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, KEYED);
      stubFetch(async () => {
        during.push(await convex.mutation(api.jobs.enqueue, KEYED));
        return Response.json({ id: "1" });
      });
      vi.runAllTimers();
      await convex.finishInProgressScheduledFunctions();
      return id;
    });

    expect(during).toStrictEqual([first]);
  });
});

describe("stopped jobs", () => {
  it("replaces a keyed job that stopped", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const ids = await faked(async () => {
      const stuck = await convex.run(async (ctx) => {
        const jobId = await ctx.db.insert("jobs", {
          args: KEYED.args,
          attempts: 0,
          key: "profile",
          operation: "getUser",
          runs: 0,
          status: "scheduled",
        });
        const scheduledId = await ctx.scheduler.runAfter(NO_DELAY_MS, internal.jobs.run, { jobId });
        await ctx.scheduler.cancel(scheduledId);
        await ctx.db.patch("jobs", jobId, { scheduledId });
        return jobId;
      });
      const unscheduled = await convex.run(
        async (ctx) =>
          await ctx.db.insert("jobs", {
            args: KEYED.args,
            attempts: 0,
            key: "other",
            operation: "getUser",
            runs: 0,
            status: "scheduled",
          }),
      );
      const replaced = await convex.mutation(api.jobs.enqueue, KEYED);
      const other = await convex.mutation(api.jobs.enqueue, { args: KEYED.args, key: "other", operation: "getUser" });
      return { other, replaced, stuck, unscheduled };
    });

    expect(new Set(Object.values(ids)).size).toBe(FOUR_JOBS);
    await expect(
      Promise.all([ids.stuck, ids.unscheduled].map(async (jobId) => await convex.query(api.jobs.get, { jobId }))),
    ).resolves.toMatchObject([STOPPED, STOPPED]);
    await expect(convex.query(api.jobs.get, { jobId: ids.stuck })).resolves.not.toHaveProperty("scheduledId");
  });
});

describe("deleted jobs", () => {
  it("does nothing for a job that no longer exists", { timeout: 10_000 }, async () => {
    expect.hasAssertions();

    const convex = componentTest();
    const jobId = await faked(async () => {
      const id = await convex.mutation(api.jobs.enqueue, { args: { id: "elonmusk" }, operation: "getUser" });
      await convex.run(async (ctx) => {
        await ctx.db.delete("jobs", id);
      });
      return id;
    });
    const recorded = stubFetch(() => Response.json({}));

    await expect(convex.action(internal.jobs.run, { jobId })).resolves.toBeNull();
    await expect(
      convex.mutation(internal.jobs.finish, { jobId, outcome: { ok: true, result: {} } }),
    ).resolves.toBeNull();
    await expect(convex.mutation(api.jobs.cancel, { jobId })).resolves.toBeNull();
    expect(recorded).toHaveLength(NO_REQUESTS);
  });
});
