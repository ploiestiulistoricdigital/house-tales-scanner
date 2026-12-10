// The admin rule through its interface, with a fake Supabase client.
import { describe, expect, test } from "bun:test";
import {
  FORBIDDEN_MESSAGE,
  authorizeAdminMutation,
  defaultMutationLimit,
  isAdmin,
} from "../src/lib/admin-access";
import { authorizeAdmin, isToolFailure } from "../src/lib/mcp/admin";

type Lookup = { data: { role: string } | null; error: { message: string } | null };

function fakeSupabase(result: Lookup) {
  const queries: [string, string][] = [];
  const query = {
    select: () => query,
    eq: (column: string, value: string) => (queries.push([column, value]), query),
    maybeSingle: async () => result,
  };
  return { client: { from: () => query } as never, queries };
}

const admin: Lookup = { data: { role: "admin" }, error: null };
const notAdmin: Lookup = { data: null, error: null };
const broken: Lookup = { data: null, error: { message: "database down" } };

describe("isAdmin", () => {
  test("is true when the user has the admin role", async () => {
    const { client, queries } = fakeSupabase(admin);
    expect(await isAdmin(client, "u-1")).toBe(true);
    expect(queries).toEqual([
      ["user_id", "u-1"],
      ["role", "admin"],
    ]);
  });

  test("is false without the role", async () => {
    expect(await isAdmin(fakeSupabase(notAdmin).client, "u-1")).toBe(false);
  });

  test("a failed lookup is an error, never 'not an admin' and never an admin", async () => {
    await expect(isAdmin(fakeSupabase(broken).client, "u-1")).rejects.toThrow("database down");
  });
});

describe("authorizeAdminMutation", () => {
  const calls: unknown[][] = [];
  const rateLimit = async (...args: unknown[]) => void calls.push(args);

  test("an admin passes and is limited under the entity key", async () => {
    calls.length = 0;
    const ctx = { supabase: fakeSupabase(admin).client, userId: "u-1" };
    await authorizeAdminMutation(ctx, defaultMutationLimit("tags"), rateLimit);
    expect(calls).toEqual([["u-1", "tags:mutate", 60, 300]]);
  });

  test("a non-admin is rejected before the limit is used", async () => {
    calls.length = 0;
    const ctx = { supabase: fakeSupabase(notAdmin).client, userId: "u-2" };
    await expect(
      authorizeAdminMutation(ctx, defaultMutationLimit("tags"), rateLimit),
    ).rejects.toThrow(FORBIDDEN_MESSAGE);
    expect(calls).toEqual([]);
  });

  test("a failed lookup is rejected before the limit is used", async () => {
    calls.length = 0;
    const ctx = { supabase: fakeSupabase(broken).client, userId: "u-1" };
    await expect(
      authorizeAdminMutation(ctx, defaultMutationLimit("tags"), rateLimit),
    ).rejects.toThrow("database down");
    expect(calls).toEqual([]);
  });

  test("a function can ask for its own limit", async () => {
    calls.length = 0;
    const ctx = { supabase: fakeSupabase(admin).client, userId: "u-1" };
    await authorizeAdminMutation(
      ctx,
      { key: "translateText", max: 150, windowSeconds: 600 },
      rateLimit,
    );
    expect(calls).toEqual([["u-1", "translateText", 150, 600]]);
  });

  test("a rate-limit failure is passed on", async () => {
    const ctx = { supabase: fakeSupabase(admin).client, userId: "u-1" };
    const limited = async () => {
      throw new Error("Rate limit exceeded. Please try again shortly.");
    };
    await expect(
      authorizeAdminMutation(ctx, defaultMutationLimit("tags"), limited),
    ).rejects.toThrow("Rate limit");
  });
});

describe("MCP authorizeAdmin", () => {
  const caller = (authenticated: boolean) => ({
    isAuthenticated: () => authenticated,
    getToken: () => "token",
    getUserId: () => "u-1",
  });

  test("an unauthenticated caller is turned away without building a client", async () => {
    const result = await authorizeAdmin(caller(false), () => {
      throw new Error("no client expected");
    });
    expect(isToolFailure(result) && result.content[0].text).toBe("Neautentificat.");
  });

  test("a non-admin gets the role message", async () => {
    const result = await authorizeAdmin(caller(true), () => fakeSupabase(notAdmin).client);
    expect(isToolFailure(result) && result.content[0].text).toBe("Necesită rol de administrator.");
    expect(isToolFailure(result) && result.isError).toBe(true);
  });

  test("a failed lookup reports its own message", async () => {
    const result = await authorizeAdmin(caller(true), () => fakeSupabase(broken).client);
    expect(isToolFailure(result) && result.content[0].text).toBe("database down");
  });

  test("an admin gets their own client and user id", async () => {
    const client = fakeSupabase(admin).client;
    const result = await authorizeAdmin(caller(true), () => client);
    expect(isToolFailure(result)).toBe(false);
    expect(result).toEqual({ supabase: client, userId: "u-1" });
  });
});
