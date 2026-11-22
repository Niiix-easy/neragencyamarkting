import { describe, expect, it } from "vitest";
import { entryAmount } from "@/lib/entry";

describe("financial entry amount", () => {
  it("preserves revenue and cost cents", () => expect(entryAmount("123.45")).toBe(123.45));
  it("rejects non-positive or invalid amounts", () => {
    for (const value of ["0", "-1", "", "NaN", "Infinity", "1.001"]) expect(() => entryAmount(value)).toThrow();
  });
});