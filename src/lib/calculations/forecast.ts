import type { MonthlySummary } from "@/types";
import { DEBT_RATIO_RISK_THRESHOLD } from "./debt-ratio";
import { addMonths } from "./months";

export const FORECAST_MONTHS = 12;

export type RiskReason = "negative_remaining" | "high_debt_ratio";

export interface RiskMonth {
  month: string;
  remaining: number;
  debtRatio: number | null;
  isProjected: boolean;
  reasons: RiskReason[];
}

/**
 * Months after `fromMonth` (up to `horizon` of them) where money runs out
 * (remaining < 0) or the debt ratio reaches the risk threshold (35%).
 */
export function getUpcomingRiskMonths(
  summaries: MonthlySummary[],
  fromMonth: string,
  horizon: number = FORECAST_MONTHS
): RiskMonth[] {
  const lastMonth = addMonths(fromMonth, horizon);
  const result: RiskMonth[] = [];

  for (const s of summaries) {
    if (s.month <= fromMonth || s.month > lastMonth) continue;
    const reasons: RiskReason[] = [];
    if (s.remaining < 0) reasons.push("negative_remaining");
    if (s.debtRatio !== null && s.debtRatio >= DEBT_RATIO_RISK_THRESHOLD) {
      reasons.push("high_debt_ratio");
    }
    if (reasons.length > 0) {
      result.push({
        month: s.month,
        remaining: s.remaining,
        debtRatio: s.debtRatio,
        isProjected: s.isProjected,
        reasons,
      });
    }
  }
  return result.sort((a, b) => a.month.localeCompare(b.month));
}
