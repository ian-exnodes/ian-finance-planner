import { daysBetween } from "@/lib/calculations/dates";
import { formatDateVi } from "@/lib/formatters";

/** "Hôm nay", "Ngày mai", or "dd/mm" for a due date seen from `today` */
export function formatDueLabel(date: string, today: string): string {
  const diff = daysBetween(today, date);
  if (diff === 0) return "Hôm nay";
  if (diff === 1) return "Ngày mai";
  return formatDateVi(date).slice(0, 5);
}
