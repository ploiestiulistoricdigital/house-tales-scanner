import { describe, expect, test } from "bun:test";
import { fold } from "../src/lib/fold";

describe("fold", () => {
  test("removes Romanian diacritics, comma and cedilla forms alike", () => {
    expect(fold("ăâîșț")).toBe("aaist");
    expect(fold("ĂÂÎȘȚ")).toBe("aaist");
    expect(fold("şţ")).toBe("st");
    expect(fold("Căsuța Ploiești")).toBe("casuta ploiesti");
  });

  test("lowercases", () => {
    expect(fold("STRADA Mare")).toBe("strada mare");
  });

  test("does not trim", () => {
    expect(fold("  Casa \n")).toBe("  casa \n");
  });

  test("is idempotent", () => {
    for (const text of ["Grădina Mare", "ȘȚ", "plain", ""]) {
      expect(fold(fold(text))).toBe(fold(text));
    }
  });

  test("leaves other scripts and symbols alone", () => {
    expect(fold("Ж-1 & 家")).toBe("ж-1 & 家");
  });
});
