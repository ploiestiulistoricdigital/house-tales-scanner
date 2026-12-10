// A write that forgets the admin check is silently open, so every POST server
// function has to declare requireAdmin, and nothing else may query user_roles.
import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const LIB = join(import.meta.dir, "..", "src", "lib");
// Public on purpose: a visitor's message needs no admin.
const PUBLIC_POSTS = new Map([["contact.functions.ts", ["sendContactMessage"]]]);

const functionFiles = readdirSync(LIB).filter((name) => name.endsWith(".functions.ts"));

test("there are server function files to check", () => {
  expect(functionFiles.length).toBeGreaterThan(5);
});

test("every POST server function declares requireAdmin", () => {
  const unguarded: string[] = [];
  for (const file of functionFiles) {
    const source = readFileSync(join(LIB, file), "utf8");
    const declarations = source.split(/export const (?=\w+ = createServerFn)/).slice(1);
    for (const declaration of declarations) {
      const name = /^(\w+)/.exec(declaration)![1];
      if (!/createServerFn\(\{ method: "POST" \}\)/.test(declaration)) continue;
      if (PUBLIC_POSTS.get(file)?.includes(name)) continue;
      if (!declaration.includes("requireAdmin(")) unguarded.push(`${file}: ${name}`);
    }
  }
  expect(unguarded).toEqual([]);
});

test("only the admin rule queries user_roles", () => {
  const root = join(LIB, "..", "..");
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (
        /\.tsx?$/.test(entry.name) &&
        /from\("user_roles"\)/.test(readFileSync(path, "utf8"))
      )
        offenders.push(relative(root, path).replace(/\\/g, "/"));
    }
  };
  walk(join(root, "src"));
  expect(offenders).toEqual(["src/lib/admin-access.ts"]);
});

test("the route guard and the admin pages ask the shared rule", () => {
  const guard = readFileSync(join(LIB, "admin-guard.ts"), "utf8");
  expect(guard).toContain('from "@/lib/admin-access"');
  const hook = readFileSync(join(LIB, "use-is-admin.ts"), "utf8");
  expect(hook).toContain('from "@/lib/admin-access"');
});
