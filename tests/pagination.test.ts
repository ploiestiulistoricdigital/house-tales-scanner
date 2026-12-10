import { describe, expect, test } from "bun:test";
import { getPageNumbers } from "../src/lib/pagination";

describe("getPageNumbers", () => {
  test("shows every page when there are 7 or fewer", () => {
    expect(getPageNumbers(1, 1)).toEqual([1]);
    expect(getPageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageNumbers(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test("near the start, a gap only at the end", () => {
    expect(getPageNumbers(1, 10)).toEqual([1, 2, "...", 10]);
    expect(getPageNumbers(3, 10)).toEqual([1, 2, 3, 4, "...", 10]);
  });

  test("in the middle, a gap on both sides", () => {
    expect(getPageNumbers(5, 10)).toEqual([1, "...", 4, 5, 6, "...", 10]);
    expect(getPageNumbers(4, 10)).toEqual([1, "...", 3, 4, 5, "...", 10]);
  });

  test("near the end, a gap only at the start", () => {
    expect(getPageNumbers(10, 10)).toEqual([1, "...", 9, 10]);
    expect(getPageNumbers(8, 10)).toEqual([1, "...", 7, 8, 9, 10]);
  });

  test("always has the first and last page, the current page, no duplicates and no page out of range", () => {
    for (const total of [1, 2, 7, 8, 9, 20]) {
      for (let current = 1; current <= total; current++) {
        const pages = getPageNumbers(current, total);
        const numbers = pages.filter((p): p is number => typeof p === "number");
        expect(numbers[0]).toBe(1);
        expect(numbers.at(-1)).toBe(total);
        expect(numbers).toContain(current);
        expect(new Set(numbers).size).toBe(numbers.length);
        expect(numbers.every((n) => n >= 1 && n <= total)).toBe(true);
        expect([...numbers].sort((x, y) => x - y)).toEqual(numbers);
        // a "..." sits exactly where page numbers are skipped, and nowhere else
        for (let i = 1; i < pages.length - 1; i++) {
          const gap = pages[i] === "...";
          const skipped = (pages[i + 1] as number) - (pages[i - 1] as number) > 1;
          if (gap) expect(skipped).toBe(true);
        }
        for (let i = 0; i < pages.length - 1; i++) {
          if (typeof pages[i] === "number" && typeof pages[i + 1] === "number") {
            expect((pages[i + 1] as number) - (pages[i] as number)).toBe(1);
          }
        }
      }
    }
  });
});
