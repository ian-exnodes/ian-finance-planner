"use client";

import { Pencil } from "lucide-react";

import { formatMonthVi, formatVND } from "@/lib/formatters";
import type { RecurringIncome } from "@/types";
import {
  MobileDataDetail,
  MobileDataList,
  MobileDataRecord,
} from "@/components/shared/mobile-data-record";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DeleteRecurringIncomeButton } from "./delete-recurring-income-button";
import { RecurringIncomeDialog } from "./recurring-income-dialog";

function shortMonth(month: string): string {
  return formatMonthVi(month).replace(/^Tháng /, "");
}

function EditButton({
  item,
  className,
}: {
  item: RecurringIncome;
  className?: string;
}) {
  return (
    <RecurringIncomeDialog
      item={item}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className={className}
          aria-label="Chỉnh sửa thu nhập định kỳ"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      }
    />
  );
}

export function RecurringIncomesTable({ items }: { items: RecurringIncome[] }) {
  return (
    <>
      <MobileDataList>
        {items.map((item) => (
          <MobileDataRecord
            key={item.id}
            title={item.name}
            amount={`${formatVND(item.amount)}/tháng`}
            notes={item.notes || undefined}
            actions={
              <>
                <EditButton item={item} className="h-11 w-11" />
                <DeleteRecurringIncomeButton id={item.id} />
              </>
            }
          >
            <MobileDataDetail label="Từ tháng">
              {shortMonth(item.start_month)}
            </MobileDataDetail>
            <MobileDataDetail label="Đến tháng" align="right">
              {item.end_month ? shortMonth(item.end_month) : "Chưa có hạn"}
            </MobileDataDetail>
          </MobileDataRecord>
        ))}
      </MobileDataList>

      <div className="hidden overflow-x-auto rounded-md border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khoản thu</TableHead>
              <TableHead className="text-right">Mỗi tháng</TableHead>
              <TableHead>Từ tháng</TableHead>
              <TableHead>Đến tháng</TableHead>
              <TableHead>Ghi chú</TableHead>
              <TableHead className="w-24 text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell className="text-right">
                  {formatVND(item.amount)}
                </TableCell>
                <TableCell>{shortMonth(item.start_month)}</TableCell>
                <TableCell>
                  {item.end_month ? shortMonth(item.end_month) : "Chưa có hạn"}
                </TableCell>
                <TableCell className="max-w-40 truncate text-muted-foreground">
                  {item.notes}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end">
                    <EditButton item={item} />
                    <DeleteRecurringIncomeButton id={item.id} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
