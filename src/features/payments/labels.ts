/** "2026-12" → "Đã trả tháng 12/2026" */
export function paidMonthLabel(month: string): string {
  const [year, monthNumber] = month.split("-");
  return `Đã trả tháng ${monthNumber}/${year}`;
}
