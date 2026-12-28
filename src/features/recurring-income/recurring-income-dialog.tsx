"use client";

import { useEffect, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";

import { monthFromDate } from "@/lib/calculations";
import type { RecurringIncome } from "@/types";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/shared/currency-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  createRecurringIncomeAction,
  updateRecurringIncomeAction,
} from "./actions";
import {
  recurringIncomeSchema,
  type RecurringIncomeValues,
} from "./schemas";

function buildDefaultValues(item?: RecurringIncome): RecurringIncomeValues {
  return item
    ? {
        name: item.name,
        amount: item.amount,
        start_month: item.start_month,
        end_month: item.end_month,
        notes: item.notes ?? "",
      }
    : {
        name: "Lương hằng tháng",
        amount: 0,
        start_month: monthFromDate(new Date()),
        end_month: null,
        notes: "",
      };
}

export function RecurringIncomeDialog({
  item,
  trigger,
}: {
  item?: RecurringIncome;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<RecurringIncomeValues>({
    resolver: zodResolver(recurringIncomeSchema),
    defaultValues: buildDefaultValues(item),
  });

  // Same reason as IncomeDialog: the instance stays mounted across saves.
  useEffect(() => {
    if (!open) return;
    setServerError(null);
    form.reset(buildDefaultValues(item));
  }, [open, item, form]);

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    setOpen(next);
  }

  function onSubmit(values: RecurringIncomeValues) {
    setServerError(null);
    startTransition(async () => {
      const result = item
        ? await updateRecurringIncomeAction(item.id, values)
        : await createRecurringIncomeAction(values);
      if (result && "error" in result) {
        setServerError(result.error);
        return;
      }
      toast({ description: "Đã lưu thu nhập định kỳ." });
      router.refresh();
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        mobileSheet
        className="md:max-w-md"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          form.setFocus("name");
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {item ? "Chỉnh sửa thu nhập định kỳ" : "Thêm thu nhập định kỳ"}
          </DialogTitle>
          <DialogDescription>
            Khoản thu lặp lại mỗi tháng. Tháng nào chưa nhập thu nhập thực tế
            sẽ được dự báo bằng các khoản này.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tên khoản thu</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Số tiền mỗi tháng (₫)</FormLabel>
                  <FormControl>
                    <CurrencyInput
                      value={field.value}
                      onChange={(value) => field.onChange(value ?? 0)}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="start_month"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Từ tháng</FormLabel>
                    <FormControl>
                      <Input type="month" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="end_month"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Đến tháng</FormLabel>
                    <FormControl>
                      <Input
                        type="month"
                        {...field}
                        value={field.value ?? ""}
                        onChange={(event) =>
                          field.onChange(event.target.value || null)
                        }
                      />
                    </FormControl>
                    <FormDescription>Bỏ trống nếu chưa có hạn.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ghi chú</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {serverError && (
              <p className="text-sm font-medium text-destructive">
                {serverError}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Đang lưu..." : "Lưu"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
