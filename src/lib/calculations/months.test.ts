import { describe, expect, it } from "vitest";
import { addMonths, monthDiff, monthRange } from "./months";

describe("months", () => {
  it("addMonths crosses year boundaries in both directions", () => {
    expect(addMonths("2026-07", 6)).toBe("2027-01");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2027-01", -1)).toBe("2026-12");
  });

  it("monthDiff counts whole months", () => {
    expect(monthDiff("2026-07", "2027-01")).toBe(6);
    expect(monthDiff("2027-01", "2026-12")).toBe(-1);
  });

  it("monthRange is inclusive and empty when reversed", () => {
    expect(monthRange("2026-11", "2027-01")).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
    expect(monthRange("2027-01", "2026-12")).toEqual([]);
  });
});
