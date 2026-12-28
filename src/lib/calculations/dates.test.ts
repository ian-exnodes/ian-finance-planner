import { describe, expect, it } from "vitest";

import {
  addDays,
  dateInMonth,
  dayOfDate,
  daysBetween,
  daysInMonth,
  monthOfDate,
  todayDateKey,
} from "./dates";

describe("todayDateKey", () => {
  it("reads the date in Vietnam time, not UTC", () => {
    // 18:30 UTC on 31/12 is already 01:30 on 01/01 in Vietnam (UTC+7)
    expect(todayDateKey(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
    expect(todayDateKey(new Date("2026-12-28T03:00:00Z"))).toBe("2026-12-28");
  });
});

describe("date key parts", () => {
  it("splits a date key", () => {
    expect(monthOfDate("2026-12-28")).toBe("2026-12");
    expect(dayOfDate("2026-12-08")).toBe(8);
  });
});

describe("daysInMonth", () => {
  it("handles month lengths and leap years", () => {
    expect(daysInMonth("2026-12")).toBe(31);
    expect(daysInMonth("2027-04")).toBe(30);
    expect(daysInMonth("2027-02")).toBe(28);
    expect(daysInMonth("2028-02")).toBe(29);
  });
});

describe("dateInMonth", () => {
  it("keeps a day that exists", () => {
    expect(dateInMonth("2027-01", 5)).toBe("2027-01-05");
    expect(dateInMonth("2027-01", 31)).toBe("2027-01-31");
  });

  it("clamps days 29–31 to the last day of a shorter month", () => {
    expect(dateInMonth("2027-02", 29)).toBe("2027-02-28");
    expect(dateInMonth("2027-02", 31)).toBe("2027-02-28");
    expect(dateInMonth("2028-02", 30)).toBe("2028-02-29");
    expect(dateInMonth("2027-04", 31)).toBe("2027-04-30");
  });
});

describe("addDays / daysBetween", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
    expect(daysBetween("2026-12-28", "2027-01-04")).toBe(7);
    expect(daysBetween("2027-01-04", "2026-12-28")).toBe(-7);
  });
});
