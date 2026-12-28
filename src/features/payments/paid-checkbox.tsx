"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";

import type { PaymentSourceType } from "@/lib/calculations";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { setPaymentPaidAction } from "./actions";

/** Checkbox that marks one period of a payment as paid, or unpaid again */
export function PaidCheckbox({
  sourceType,
  sourceId,
  month,
  paid,
  name,
  label,
  className,
}: {
  sourceType: PaymentSourceType;
  sourceId: string;
  month: string;
  paid: boolean;
  /** What is being paid — used for the accessible name */
  name: string;
  /** Optional visible text next to the box */
  label?: string;
  className?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [optimisticPaid, setOptimisticPaid] = useOptimistic(paid);
  const { toast } = useToast();
  const router = useRouter();

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked;
    startTransition(async () => {
      setOptimisticPaid(next);
      const result = await setPaymentPaidAction({
        sourceType,
        sourceId,
        month,
        paid: next,
      });
      if (result && "error" in result) {
        toast({ variant: "destructive", description: result.error });
        return;
      }
      router.refresh();
    });
  }

  return (
    <label
      className={cn(
        "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 md:min-h-0 md:min-w-0",
        isPending && "opacity-60",
        className
      )}
    >
      <input
        type="checkbox"
        checked={optimisticPaid}
        onChange={onChange}
        disabled={isPending}
        aria-label={`Đã trả: ${name}`}
        className="h-4 w-4 shrink-0 cursor-pointer rounded border-input accent-primary"
      />
      {label ? <span className="text-sm">{label}</span> : null}
    </label>
  );
}
