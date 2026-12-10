import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { runDelete } from "../src/lib/use-confirm-delete";

describe("runDelete", () => {
  test("on success: run gets the item, onDone runs once with it, onError never", async () => {
    const calls: string[] = [];
    await runDelete(
      async (item: { id: string }) => void calls.push(`run:${item.id}`),
      { id: "a" },
      { onDone: (item) => void calls.push(`done:${item.id}`), onError: () => calls.push("error") },
    );
    expect(calls).toEqual(["run:a", "done:a"]);
  });

  test("on failure: onError gets the message and onDone never runs", async () => {
    const calls: (string | null)[] = [];
    await runDelete(
      async () => {
        throw new Error("violates foreign key constraint");
      },
      "x",
      { onDone: () => void calls.push("done"), onError: (message) => void calls.push(message) },
    );
    expect(calls).toEqual(["violates foreign key constraint"]);
  });

  test("a rejection that is not an Error, or has no message, gives null", async () => {
    for (const reason of ["boom", undefined, null, new Error("")]) {
      const seen: (string | null)[] = [];
      await runDelete(() => Promise.reject(reason), 1, { onError: (message) => void seen.push(message) });
      expect(seen).toEqual([null]);
    }
  });

  test("onDone is optional", async () => {
    await expect(runDelete(async () => {}, 1, { onError: () => {} })).resolves.toBeUndefined();
  });

  test("a failing onDone is not reported as a failed delete", async () => {
    const errors: (string | null)[] = [];
    await expect(
      runDelete(async () => {}, 1, {
        onDone: () => {
          throw new Error("refresh broke");
        },
        onError: (message) => void errors.push(message),
      }),
    ).rejects.toThrow("refresh broke");
    expect(errors).toEqual([]);
  });
});

// A confirm-then-delete flow written by hand loses the failure policy: the
// copies that forgot a try/catch failed silently. Every confirm dialog goes
// through useConfirmDelete, which owns it.
describe("confirm-delete guard", () => {
  const SRC = join(import.meta.dir, "..", "src");
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? sources(join(dir, entry.name))
        : /\.tsx?$/.test(entry.name)
          ? [join(dir, entry.name)]
          : [],
    );
  const files = sources(SRC);

  test("there are sources to scan", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  test("no component keeps its own pendingDelete state", () => {
    const offenders = files
      .filter((file) => /\[\s*pendingDelete\w*\s*,\s*setPendingDelete\w*\s*\]/.test(readFileSync(file, "utf8")))
      .map((file) => relative(SRC, file));
    expect(offenders).toEqual([]);
  });

  test("every ConfirmDialog gets its props from useConfirmDelete", () => {
    const offenders = files
      .filter((file) => !file.endsWith("ConfirmDialog.tsx"))
      .filter((file) => {
        const source = readFileSync(file, "utf8");
        return /<ConfirmDialog\b/.test(source) && !source.includes("useConfirmDelete");
      })
      .map((file) => relative(SRC, file));
    expect(offenders).toEqual([]);
  });
});
