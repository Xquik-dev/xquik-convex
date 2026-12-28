import { describe, expect, expectTypeOf, it, vi } from "vitest";
import type { GenericDataModel, GenericMutationCtx } from "convex/server";
import type { OperationArgs, OperationName, ScheduleArgs } from "#src/client.ts";
import { components } from "#example/convex/_generated/api.js";
import { convexTest } from "convex-test";
import { faked } from "./helpers.js";
import { register } from "#src/test.ts";
import schema from "#example/convex/schema.ts";
import { Xquik } from "#src/client.ts";

type MutationCtx = Pick<GenericMutationCtx<GenericDataModel>, "runMutation">;

interface Shared {
  readonly account: string;
  readonly idempotencyKey: string;
}

const modules = import.meta.glob("#example/convex/**/*.ts");
const xquik = new Xquik(components.xquik);

async function wrap<Name extends OperationName>(
  ctx: MutationCtx,
  operation: Name,
  args: ScheduleArgs<Name>,
): Promise<string> {
  return await xquik.schedule(ctx, operation, args);
}

async function wrapKeyed<Name extends OperationName>(
  ctx: MutationCtx,
  operation: Name,
  args: OperationArgs<Name>,
): Promise<string> {
  return await xquik.schedule(ctx, operation, args);
}

async function enqueued(schedule: (ctx: MutationCtx) => Promise<string>): Promise<unknown> {
  vi.stubEnv("XQUIK_API_KEY", "xq_test");
  const backend = convexTest(schema, modules);
  register(backend);
  const calls = await faked(
    async () =>
      await backend.mutation(async (ctx) => {
        const sent = vi.spyOn(ctx, "runMutation");
        await schedule(ctx);
        return JSON.stringify(sent.mock.calls.map((call): unknown => call[1]));
      }),
  );
  const jobs: unknown = JSON.parse(calls);
  return jobs;
}

describe("the arguments schedule takes for 1 operation", () => {
  it("make only the idempotency key optional", { timeout: 5000 }, async () => {
    expect.hasAssertions();

    expectTypeOf<{ account: string }>().toExtend<ScheduleArgs<"createTweet">>();
    expectTypeOf<Shared>().toExtend<ScheduleArgs<"createTweet">>();
    expectTypeOf<{ idempotencyKey: string }>().not.toExtend<ScheduleArgs<"createTweet">>();
    expectTypeOf<{ id: string }>().toExtend<ScheduleArgs<"getUser">>();
    expectTypeOf<ScheduleArgs<"getUser">>().not.toHaveProperty("idempotencyKey");

    const args = { id: "NASA" };

    await expect(enqueued(async (ctx) => await xquik.schedule(ctx, "getUser", args))).resolves.toStrictEqual([
      { args, operation: "getUser" },
    ]);
  });

  it("pass through generic wrappers with or without the key", { timeout: 5000 }, async () => {
    expect.hasAssertions();

    const unkeyed = { account: "NASA", text: "hi" };
    const keyed = { account: "NASA", idempotencyKey: "launch-1", text: "hi" };

    await expect(enqueued(async (ctx) => await wrap(ctx, "createTweet", unkeyed))).resolves.toStrictEqual([
      { args: unkeyed, operation: "createTweet" },
    ]);
    await expect(enqueued(async (ctx) => await wrapKeyed(ctx, "createTweet", keyed))).resolves.toStrictEqual([
      { args: keyed, operation: "createTweet" },
    ]);
  });
});

describe("the arguments schedule takes for a union of operations", () => {
  it.each(["createTweet", "sendDm"] as const)(
    "accept every field of createTweet or sendDm, as with %s",
    { timeout: 5000 },
    async (operation) => {
      expect.hasAssertions();

      expectTypeOf(operation).toEqualTypeOf<"createTweet" | "sendDm">();

      const jobs = await enqueued(
        async (ctx) =>
          await xquik.schedule(ctx, operation, {
            account: "NASA",
            idempotencyKey: "launch-1",
            text: "hi",
            userId: "7",
          }),
      );

      expect(jobs).toStrictEqual([
        { args: { account: "NASA", idempotencyKey: "launch-1", text: "hi", userId: "7" }, operation },
      ]);
    },
  );

  it("reject fields that complete no operation", { timeout: 5000 }, async () => {
    expect.hasAssertions();

    expectTypeOf<Shared>().not.toExtend<ScheduleArgs<"followUser" | "sendDm">>();
    expectTypeOf<Shared & { readonly id: string }>().toExtend<ScheduleArgs<"followUser" | "sendDm">>();
    expectTypeOf<Shared & { readonly text: string; readonly userId: string }>().toExtend<
      ScheduleArgs<"followUser" | "sendDm">
    >();

    const args = { account: "NASA", id: "11348282" };

    await expect(enqueued(async (ctx) => await wrap(ctx, "followUser", args))).resolves.toStrictEqual([
      { args, operation: "followUser" },
    ]);
  });
});
