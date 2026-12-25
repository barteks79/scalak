"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** Pytanie „na pewno?” przed przerwaniem albo skasowaniem czegoś. Kliknięcie obok go nie zamyka, a Escape znaczy „nie”. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  keep,
  confirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  keep: string;
  confirm: string;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="gap-0 p-6 text-base sm:max-w-md sm:rounded-2xl">
        <DialogTitle className="text-2xl leading-tight">{title}</DialogTitle>
        <DialogDescription className="mt-3 text-base">{description}</DialogDescription>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <DialogClose render={<Button variant="outline" size="xl" />}>{keep}</DialogClose>
          <DialogClose render={<Button size="xl" className="bg-destructive hover:bg-destructive/85" />} onClick={onConfirm}>
            {confirm}
          </DialogClose>
        </div>
      </DialogContent>
    </AlertDialog.Root>
  );
}

/** Przy odświeżaniu i zamykaniu karty pyta sama przeglądarka, bo własnego okna wtedy nie pokaże. */
export function useUnsentWarning(unsent: boolean) {
  useEffect(() => {
    if (!unsent) return;
    const ask = (event: BeforeUnloadEvent) => {
      // Chrome wysyła to zdarzenie także po kliknięciu telefonu albo maila, choć strona wtedy zostaje.
      if (!document.activeElement?.matches('a[href^="tel:"], a[href^="mailto:"]')) event.preventDefault();
    };
    addEventListener("beforeunload", ask);
    return () => removeEventListener("beforeunload", ask);
  }, [unsent]);
}
