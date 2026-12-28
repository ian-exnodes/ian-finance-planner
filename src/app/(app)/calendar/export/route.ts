import { NextResponse } from "next/server";

import {
  addMonths,
  buildPaymentsIcs,
  getPaymentsBetween,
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

  const firstMonth = monthOfDate(todayDateKey());
  const lastMonth = addMonths(firstMonth, CALENDAR_EXPORT_MONTHS - 1);
  const payments = getPaymentsBetween(
    dateInMonth(firstMonth, 1),
    dateInMonth(lastMonth, daysInMonth(lastMonth)),
    await getPaymentSources()
  );

  return new NextResponse(buildPaymentsIcs(payments), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="lich-thanh-toan.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
