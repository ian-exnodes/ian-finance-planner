import { addDays } from "./dates";
import type { DatedPayment, PaymentSourceType } from "./upcoming-payments";

// Builds an iCalendar (RFC 5545) file: one all-day event per payment period.
// Events are written out one by one instead of using RRULE, because a due day
// of 29–31 has to move to the last day in shorter months.

const UID_DOMAIN = "ian-finance-planner";
/** Reminder this many days before the due date */
export const ICS_REMINDER_DAYS = 2;

const TYPE_LABELS: Record<PaymentSourceType, string> = {
  fixed_cost: "Chi phí cố định",
  installment: "Trả góp",
  credit_card: "Sao kê thẻ tín dụng",
};

const encoder = new TextEncoder();

/** Escapes a TEXT value: backslash, semicolon, comma and line breaks */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * Folds a content line so no line is longer than 75 bytes, never splitting a
 * multi-byte character; continuation lines start with one space.
 */
export function foldIcsLine(line: string): string {
  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  // the leading space of a continuation line counts toward its 75 bytes
  let limit = 75;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (currentBytes + size > limit) {
      parts.push(current);
      current = "";
      currentBytes = 0;
      limit = 74;
    }
    current += char;
    currentBytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function compactDate(date: string): string {
  return date.replace(/-/g, "");
}

function utcStamp(now: Date): string {
  return now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function formatAmount(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} đ`;
}

/**
 * Calendar text for the given payments. `now` only fills DTSTAMP, so the
 * same payments always produce the same events (stable UIDs → re-importing
 * updates events instead of duplicating them).
 */
export function buildPaymentsIcs(
  payments: DatedPayment[],
  options: { now?: Date; calendarName?: string } = {}
): string {
  const stamp = utcStamp(options.now ?? new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${UID_DOMAIN}//Payment calendar//VI`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(options.calendarName ?? "Lịch thanh toán")}`,
  ];

  for (const payment of payments) {
    const summary = `${payment.name} — ${formatAmount(payment.amount)}`;
    const description = `${TYPE_LABELS[payment.sourceType]} · kỳ ${payment.month.slice(5)}/${payment.month.slice(0, 4)} · ${formatAmount(payment.amount)}`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${payment.sourceType}-${payment.sourceId}-${payment.month}@${UID_DOMAIN}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compactDate(payment.date)}`,
      // DTEND of an all-day event is the day after (exclusive)
      `DTEND;VALUE=DATE:${compactDate(addDays(payment.date, 1))}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      `CATEGORIES:${escapeIcsText(TYPE_LABELS[payment.sourceType])}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Sắp đến hạn: ${summary}`)}`,
      `TRIGGER:-P${ICS_REMINDER_DAYS}D`,
      "END:VALARM",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}
