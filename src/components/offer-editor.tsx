"use client";

import { Form } from "@base-ui/react/form";
import { useState, useTransition } from "react";
import { saveOffer } from "@/app/panel/actions";
import { ConfirmDialog, useUnsentWarning } from "@/components/confirm-dialog";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatPrice, MAX_PRICE, MAX_STOCK } from "@/lib/products";
import { pl } from "@/lib/shop";

const whole = (value: string, min: number, max: number) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;
const checkPrice = (value: string) => (whole(value, 1, MAX_PRICE) ? null : `Wpisz całe złote, od 1 do ${formatPrice(MAX_PRICE)}.`);
const checkStock = (value: string) => (whole(value, 0, MAX_STOCK) ? null : `Od 0 do ${MAX_STOCK}.`);

export function OfferEditor({
  id,
  name,
  price,
  oldPrice,
  variants,
}: {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  variants: { id: string; color?: string; stock: number }[];
}) {
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, startSaving] = useTransition();
  useUnsentWarning(open && changed);

  const save = (values: Record<string, unknown>) =>
    startSaving(async () => {
      const saved = await saveOffer(id, {
        price: Number(values.price),
        oldPrice: values.oldPrice ? Number(values.oldPrice) : null,
        // Tylko zmienione stany, żeby nie nadpisać sztuk sprzedanych, gdy okno było otwarte.
        stock: Object.fromEntries(
          variants.flatMap((v) => (Number(values[v.id]) === v.stock ? [] : [[v.id, Number(values[v.id])]])),
        ),
      }).catch(() => false);
      setFailed(!saved);
      if (saved) setOpen(false);
    });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // W trakcie zapisu nic nie przepadnie, więc nie ma o co pytać.
        if (!next && changed && !saving) return setLeaving(true);
        setOpen(next);
        setFailed(false);
        setChanged(false);
      }}
    >
      <DialogTrigger render={<Button variant="outline" className="h-10 px-4 text-base" />}>
        Edytuj<span className="sr-only">: {name}</span>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-6 text-base sm:max-w-lg sm:rounded-2xl">
        <DialogTitle className="pr-8 text-2xl leading-tight">{pl(name)}</DialogTitle>
        <DialogDescription className="mt-2 text-base">Zmiany od razu widać w&nbsp;sklepie.</DialogDescription>
        <Form onFormSubmit={save} onChange={() => setChanged(true)} className="mt-6 grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Cena w złotych" name="price" inputMode="numeric" defaultValue={price} validate={checkPrice} />
            <Field
              label="Cena przed obniżką"
              name="oldPrice"
              inputMode="numeric"
              defaultValue={oldPrice ?? ""}
              hint="Puste pole kończy promocję."
              validate={(value, all) =>
                !value ? null : (checkPrice(value) ?? (Number(value) > Number(all.price) ? null : "Musi być wyższa od ceny."))
              }
            />
          </div>
          <fieldset>
            <legend className="font-medium">Sztuki w&nbsp;magazynie</legend>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {variants.map((v) => (
                <Field
                  key={v.id}
                  label={v.color ?? "Razem"}
                  name={v.id}
                  inputMode="numeric"
                  defaultValue={v.stock}
                  validate={checkStock}
                />
              ))}
            </div>
          </fieldset>
          {failed && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-destructive">
              Nie udało się zapisać. Spróbuj ponownie za chwilę.
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <DialogClose render={<Button variant="outline" size="xl" />}>Anuluj</DialogClose>
            <Button type="submit" size="xl" disabled={saving}>
              {saving ? "Zapisywanie…" : "Zapisz"}
            </Button>
          </div>
        </Form>
      </DialogContent>
      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        onConfirm={() => setOpen(false)}
        title="Odrzucić zmiany?"
        description="Nie zostały jeszcze zapisane, więc przepadną."
        keep="Wróć do edycji"
        confirm="Odrzuć zmiany"
      />
    </Dialog>
  );
}
