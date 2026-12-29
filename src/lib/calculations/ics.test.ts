import { describe, expect, it } from "vitest";

import { buildPaymentsIcs, escapeIcsText, foldIcsLine } from "./ics";
import type { DatedPayment } from "./upcoming-payments";

const now = new Date("2026-12-28T07:30:00Z");

function payment(overrides: Partial<DatedPayment> = {}): DatedPayment {
  return {
    key: "fixed_cost:rent:2027-01",
    sourceType: "fixed_cost",
    sourceId: "rent",
    month: "2027-01",
    date: "2027-01-05",
    name: "Tiền thuê nhà",
    amount: 5_000_000,
    ...overrides,
  };
}

/** Undo line folding, then split into content lines */
function unfold(ics: string): string[] {
  return ics.replace(/\r\n /g, "").split("\r\n");
}

describe("escapeIcsText", () => {
  it("escapes the characters RFC 5545 reserves", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
  });
});

describe("foldIcsLine", () => {
  it("leaves short lines alone", () => {
    expect(foldIcsLine("SUMMARY:abc")).toBe("SUMMARY:abc");
  });

  it("keeps every physical line within 75 bytes without splitting characters", () => {
    const line = `SUMMARY:${"Tiền thuê nhà tháng này ".repeat(8)}`;
    const folded = foldIcsLine(line);
    const physical = folded.split("\r\n");
    expect(physical.length).toBeGreaterThan(1);
    const encoder = new TextEncoder();
    for (const part of physical) {
      expect(encoder.encode(part).length).toBeLessThanOrEqual(75);
    }
    for (const part of physical.slice(1)) {
      expect(part.startsWith(" ")).toBe(true);
    }
    // unfolding gives the original text back, character for character
    expect(folded.replace(/\r\n /g, "")).toBe(line);
  });
});

describe("buildPaymentsIcs", () => {
  it("wraps events in a calendar and uses CRLF line endings", () => {
    const ics = buildPaymentsIcs([payment()], { now });
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    // no bare line feeds
    expect(ics.replace(/\r\n/g, "")).not.toContain("\n");
  });

  it("writes one all-day event per payment with a stable UID", () => {
    const lines = unfold(
      buildPaymentsIcs(
        [
          payment(),
          payment({
            key: "installment:phone:2027-02",
            sourceType: "installment",
            sourceId: "phone",
            month: "2027-02",
            date: "2027-02-28",
            name: "Điện thoại",
            amount: 2_000_000,
          }),
        ],
        { now }
      )
    );
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(2);
    expect(lines.filter((l) => l === "END:VEVENT")).toHaveLength(2);
    expect(lines).toContain("UID:fixed_cost-rent-2027-01@ian-finance-planner");
    expect(lines).toContain("UID:installment-phone-2027-02@ian-finance-planner");
    expect(lines).toContain("DTSTAMP:20261228T073000Z");
    expect(lines).toContain("DTSTART;VALUE=DATE:20270105");
    expect(lines).toContain("DTEND;VALUE=DATE:20270106");
    // the day after 28/02 is 01/03
    expect(lines).toContain("DTSTART;VALUE=DATE:20270228");
    expect(lines).toContain("DTEND;VALUE=DATE:20270301");
    expect(lines).toContain("SUMMARY:Tiền thuê nhà — 5.000.000 đ");
  });

  it("adds a reminder two days before each event", () => {
    const lines = unfold(buildPaymentsIcs([payment()], { now }));
    expect(lines).toContain("BEGIN:VALARM");
    expect(lines).toContain("ACTION:DISPLAY");
    expect(lines).toContain("TRIGGER:-P2D");
    expect(lines).toContain("END:VALARM");
  });

  it("escapes names and gives the same output for the same input", () => {
    const tricky = payment({ name: "Điện, nước; internet" });
    const first = buildPaymentsIcs([tricky], { now });
    expect(unfold(first)).toContain(
      "SUMMARY:Điện\\, nước\\; internet — 5.000.000 đ"
    );
    expect(buildPaymentsIcs([tricky], { now })).toBe(first);
  });

  it("produces a valid empty calendar", () => {
    const lines = unfold(buildPaymentsIcs([], { now }));
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines).not.toContain("BEGIN:VEVENT");
    expect(lines[lines.length - 2]).toBe("END:VCALENDAR");
  });
});
