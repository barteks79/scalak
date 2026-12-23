"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setOrderStatus } from "@/app/panel/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nextStatuses, orderNumber, statuses, type DeliveryId, type OrderStatus } from "@/lib/order";
import { cn } from "@/lib/utils";

const dots: Record<OrderStatus, string> = {
  nowe: "bg-primary",
  realizacja: "bg-amber-500",
  wyslane: "bg-violet-500",
  zakonczone: "bg-green-600",
  anulowane: "bg-input",
};

export function StatusName({ status }: { status: OrderStatus }) {
  return (
    <span className="flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dots[status])} />
      {statuses[status]}
    </span>
  );
}

export function StatusSelect({ id, status, delivery }: { id: number; status: OrderStatus; delivery: DeliveryId }) {
  const [shown, setShown] = useOptimistic(status);
  const [saving, startSaving] = useTransition();
  const [failed, setFailed] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const next = nextStatuses(status, delivery);
  if (next.length === 0) return <StatusName status={status} />;

  const save = (value: OrderStatus) =>
    startSaving(async () => {
      setShown(value);
      setFailed(!(await setOrderStatus(id, value).catch(() => false)));
    });

  return (
    <>
      <Select
        value={shown}
        disabled={saving}
        onValueChange={(value) => (value === "anulowane" ? setCancelling(true) : value && save(value))}
      >
        <SelectTrigger
          aria-label={`Status zamówienia ${orderNumber(id)}`}
          className="w-40 bg-card pl-3 text-base data-[size=default]:h-10"
        >
          <SelectValue>{(value: OrderStatus) => <StatusName status={value} />}</SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} align="start">
          {(Object.keys(statuses) as OrderStatus[])
            .filter((s) => s === status || next.includes(s))
            .map((s) => (
              <SelectItem key={s} value={s} className="py-2.5 pl-3 text-base">
                <StatusName status={s} />
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
      {failed && (
        <p role="alert" className="mt-1.5 text-sm text-destructive">
          Nie zapisano. Odśwież stronę.
        </p>
      )}
      <Dialog open={cancelling} onOpenChange={setCancelling}>
        <DialogContent className="gap-0 p-6 text-base sm:max-w-md sm:rounded-2xl">
          <DialogTitle className="pr-8 text-2xl leading-tight">Anulować {orderNumber(id)}?</DialogTitle>
          <DialogDescription className="mt-3 text-base">
            Produkty wrócą do sprzedaży. Tego nie da się cofnąć.
          </DialogDescription>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <DialogClose render={<Button variant="outline" size="xl" />}>Zostaw</DialogClose>
            <Button
              size="xl"
              className="bg-destructive hover:bg-destructive/85"
              onClick={() => {
                setCancelling(false);
                save("anulowane");
              }}
            >
              Anuluj zamówienie
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
