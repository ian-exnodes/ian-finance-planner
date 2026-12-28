"use client";

import { useId, useState } from "react";

import {
  PAYOFF_STRATEGIES,
  addMonths,
  simulatePayoff,
  type PayoffDebt,
  type PayoffResult,
} from "@/lib/calculations";
import { formatMonthVi, formatVND } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { CurrencyInput } from "@/components/shared/currency-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BalanceChart } from "./balance-chart";
import { DEBT_KIND_LABELS, STRATEGY_LABELS } from "./labels";

const QUICK_EXTRAS = [500_000, 1_000_000, 2_000_000];

function formatRate(rate: number): string {
  return `${String(+rate.toFixed(2)).replace(".", ",")}%/năm`;
}

/** Month 1 of the simulation is currentMonth */
function payoffMonthLabel(currentMonth: string, month: number): string {
  const [y, m] = addMonths(currentMonth, month - 1).split("-");
  return `${m}/${y}`;
}

function pickRecommended(results: PayoffResult[]): PayoffResult | null {
  const [minimum, ...others] = results;
  let best: PayoffResult | null = null;
  for (const result of others) {
    if (!result.paidOff) continue;
    if (
      best === null ||
      result.totalInterest < best.totalInterest ||
      (result.totalInterest === best.totalInterest &&
        result.months < best.months)
    ) {
      best = result;
    }
  }
  if (best === null) return null;
  const beatsMinimum =
    !minimum.paidOff ||
    best.totalInterest < minimum.totalInterest ||
    best.months < minimum.months;
  return beatsMinimum ? best : null;
}

function StrategyCard({
  result,
  minimum,
  currentMonth,
  recommended,
}: {
  result: PayoffResult;
  minimum: PayoffResult;
  currentMonth: string;
  recommended: boolean;
}) {
  const label = STRATEGY_LABELS[result.strategy];
  const monthsSaved =
    result.paidOff && minimum.paidOff ? minimum.months - result.months : 0;
  const interestSaved =
    result.paidOff && minimum.paidOff
      ? minimum.totalInterest - result.totalInterest
      : 0;
  const savings = [
    monthsSaved > 0 ? `sớm hơn ${monthsSaved} tháng` : null,
    interestSaved > 0 ? `bớt ${formatVND(interestSaved)} tiền lãi` : null,
  ].filter(Boolean);

  return (
    <Card className={cn(recommended && "border-primary")}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{label.name}</CardTitle>
          {recommended && <Badge>Đề xuất</Badge>}
        </div>
        <CardDescription>{label.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {result.paidOff ? (
          <div>
            <p className="text-xs text-muted-foreground">Hết nợ vào</p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatMonthVi(addMonths(currentMonth, result.months - 1))}
            </p>
            <p className="text-sm text-muted-foreground">
              sau {result.months} tháng
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs text-muted-foreground">Hết nợ vào</p>
            <p className="text-lg font-semibold text-destructive">
              Không trả hết trong 50 năm
            </p>
            <p className="text-sm text-muted-foreground">
              Số trả mỗi tháng không đủ bù tiền lãi.
            </p>
          </div>
        )}
        <dl className="space-y-1 text-sm tabular-nums">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Tổng tiền lãi</dt>
            <dd className="font-medium">
              {result.paidOff ? formatVND(result.totalInterest) : "—"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Tổng phải trả</dt>
            <dd className="font-medium">
              {result.paidOff ? formatVND(result.totalPaid) : "—"}
            </dd>
          </div>
        </dl>
        {result.strategy !== "minimum" && result.paidOff && (
          <p className="text-sm text-muted-foreground">
            {!minimum.paidOff
              ? "Chỉ trả tối thiểu thì không hết nợ."
              : savings.length > 0
                ? `So với chỉ trả tối thiểu: ${savings.join(", ")}.`
                : "Kết quả giống chỉ trả tối thiểu."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function DebtPlanView({
  debts,
  currentMonth,
}: {
  debts: PayoffDebt[];
  currentMonth: string;
}) {
  const extraId = useId();
  const [extra, setExtra] = useState<number | null>(0);

  const results = PAYOFF_STRATEGIES.map((strategy) =>
    simulatePayoff(debts, extra ?? 0, strategy)
  );
  const [minimum, snowball, avalanche] = results;
  const recommended = pickRecommended(results);

  const totalBalance = debts.reduce((sum, d) => sum + d.balance, 0);
  const totalMinimum = debts.reduce((sum, d) => sum + d.minPayment, 0);
  const payoffMonthOf = (result: PayoffResult, id: string) => {
    const month = result.payoffOrder.find((d) => d.id === id)?.month;
    return month ? payoffMonthLabel(currentMonth, month) : "—";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-end justify-between gap-4 pt-6">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              Tổng dư nợ · {debts.length} khoản
            </p>
            <p className="text-2xl font-semibold tabular-nums">
              {formatVND(totalBalance)}
            </p>
            <p className="text-sm text-muted-foreground tabular-nums">
              Trả tối thiểu {formatVND(totalMinimum)}/tháng
            </p>
          </div>
          <div className="w-full space-y-2 sm:w-auto">
            <Label htmlFor={extraId}>Trả thêm mỗi tháng</Label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-full sm:w-48">
                <CurrencyInput
                  id={extraId}
                  value={extra}
                  onChange={setExtra}
                  placeholder="0"
                />
              </div>
              {QUICK_EXTRAS.map((amount) => (
                <Button
                  key={amount}
                  type="button"
                  size="sm"
                  variant={extra === amount ? "default" : "outline"}
                  onClick={() => setExtra(amount)}
                >
                  +{amount / 1_000_000 >= 1 ? `${amount / 1_000_000}tr` : `${amount / 1000}k`}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Áp dụng cho Snowball và Avalanche.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {results.map((result) => (
          <StrategyCard
            key={result.strategy}
            result={result}
            minimum={minimum}
            currentMonth={currentMonth}
            recommended={recommended?.strategy === result.strategy}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dư nợ theo thời gian</CardTitle>
          <CardDescription>
            Tổng dư nợ còn lại ở đầu mỗi tháng theo từng cách trả.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BalanceChart results={results} currentMonth={currentMonth} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Các khoản nợ</CardTitle>
          <CardDescription>
            Lãi suất đặt trong form sửa khoản trả góp hoặc thẻ; để trống được
            tính là 0%.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Khoản nợ</TableHead>
                <TableHead className="text-right">Dư nợ</TableHead>
                <TableHead className="text-right">Lãi suất</TableHead>
                <TableHead className="text-right">Tối thiểu/tháng</TableHead>
                <TableHead className="text-right">Hết nợ (Snowball)</TableHead>
                <TableHead className="text-right">Hết nợ (Avalanche)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {debts.map((debt) => (
                <TableRow key={`${debt.kind}-${debt.id}`}>
                  <TableCell>
                    <p className="font-medium">{debt.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {DEBT_KIND_LABELS[debt.kind]}
                    </p>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatVND(Math.round(debt.balance))}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatRate(debt.annualRate)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatVND(debt.minPayment)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {payoffMonthOf(snowball, debt.id)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {payoffMonthOf(avalanche, debt.id)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cách tính</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              Tháng đầu tiên là tháng hiện tại. Lãi mỗi tháng = lãi suất năm /
              12, cộng vào dư nợ trước khi trả.
            </li>
            <li>
              Trả góp: dư nợ = số kỳ còn lại × tiền trả mỗi kỳ. Nếu có lãi suất,
              dư nợ là phần gốc còn lại của các kỳ đó.
            </li>
            <li>
              Thẻ tín dụng: dư nợ = các giao dịch chưa trả; mức trả tối thiểu
              giả định 5% dư nợ (ít nhất 100.000 ₫), giữ cố định mỗi tháng.
            </li>
            <li>
              Snowball và Avalanche: khi một khoản hết nợ, tiền đang trả cho
              khoản đó được dồn sang khoản tiếp theo.
            </li>
            <li>
              Đây là mô phỏng để so sánh; số thực tế tùy hợp đồng và phí của
              từng khoản.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
