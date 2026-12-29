import { NextResponse } from "next/server";

import {
  addMonths,
  buildPaymentsIcs,
  getPaymentStatusesBetween,
} from "@/lib/calculations";
import {
  dateInMonth,
  daysInMonth,
  monthOfDate,
  todayDateKey,
} from "@/lib/calculations/dates";
import { createClient } from "@/lib/supabase/server";
import { CALENDAR_EXPORT_MONTHS } from "@/features/calendar/labels";
import { getPaymentSources } from "@/features/calendar/loader";
import { getPaymentRecords } from "@/features/payments/repository";

// Per-user data: never cache or prerender.
export const dynamic = "force-dynamic";

/** Downloads the payment schedule of this month and the following ones as .ics */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const today = todayDateKey();
  const firstMonth = monthOfDate(today);
  const lastMonth = addMonths(firstMonth, CALENDAR_EXPORT_MONTHS - 1);
  const [sources, records] = await Promise.all([
    getPaymentSources(),
    getPaymentRecords(firstMonth, lastMonth),
  ]);
  // Periods already paid need no reminder
  const payments = getPaymentStatusesBetween(
    dateInMonth(firstMonth, 1),
    dateInMonth(lastMonth, daysInMonth(lastMonth)),
    sources,
    records,
    today
  )
    .filter((p) => !p.isPaid)
    .map((p) => ({ ...p, amount: p.remainingAmount }));

  return new NextResponse(buildPaymentsIcs(payments), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="lich-thanh-toan.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
