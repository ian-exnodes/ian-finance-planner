import Link from "next/link";
import { ShieldCheck, TriangleAlert } from "lucide-react";

import { FORECAST_MONTHS, type RiskMonth } from "@/lib/calculations";
import { formatMonthVi, formatVND } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const MAX_LISTED = 4;

function describeRisk(risk: RiskMonth): string {
  const parts: string[] = [];
  if (risk.reasons.includes("negative_remaining")) {
    parts.push(`thiếu ${formatVND(Math.abs(risk.remaining))}`);
  }
  if (risk.reasons.includes("high_debt_ratio") && risk.debtRatio !== null) {
    parts.push(`tỷ lệ trả nợ ${Math.round(risk.debtRatio * 100)}%`);
  }
  return parts.join(" · ");
}

export function RiskMonthsCard({
  riskMonths,
  hasForecastIncome,
}: {
  riskMonths: RiskMonth[];
  hasForecastIncome: boolean;
}) {
  const listed = riskMonths.slice(0, MAX_LISTED);
  const hiddenCount = riskMonths.length - listed.length;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Tháng rủi ro sắp tới
        </CardTitle>
        <CardDescription>
          {FORECAST_MONTHS} tháng tới: tháng thiếu tiền hoặc tỷ lệ trả nợ từ
          35% trở lên.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasForecastIncome ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Chưa có thu nhập cho các tháng tới nên chưa dự báo được.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/incomes">Thêm thu nhập định kỳ</Link>
            </Button>
          </div>
        ) : riskMonths.length === 0 ? (
          <div>
            <p className="text-2xl font-semibold">0 tháng</p>
            <p
              className="mt-1 flex items-center gap-1 text-sm font-medium"
              style={{ color: "#0ca30c" }}
            >
              <ShieldCheck className="h-4 w-4" />
              Không có tháng rủi ro trong {FORECAST_MONTHS} tháng tới
            </p>
          </div>
        ) : (
          <div>
            <p className="flex items-center gap-2 text-2xl font-semibold text-destructive">
              <TriangleAlert className="h-5 w-5" />
              {riskMonths.length} tháng
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {listed.map((risk) => (
                <li key={risk.month} className="flex flex-wrap gap-x-2">
                  <span className="font-medium">
                    {formatMonthVi(risk.month).replace(/^Tháng /, "")}
                    {risk.isProjected ? " (dự báo)" : ""}
                  </span>
                  <span className="text-muted-foreground">
                    {describeRisk(risk)}
                  </span>
                </li>
              ))}
            </ul>
            {hiddenCount > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">
                và {hiddenCount} tháng khác
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
