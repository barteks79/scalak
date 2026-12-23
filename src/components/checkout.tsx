"use client";

import { Form } from "@base-ui/react/form";
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { placeOrder } from "@/app/actions";
import { Field } from "@/components/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  cartLines,
  check,
  deliveries,
  linesTotal,
  orderNumber,
  payments,
  type Cart,
  type DeliveryId,
  type Detail,
  type Details,
  type OrderLine,
  type PaymentId,
} from "@/lib/order";
import { formatPrice, photo } from "@/lib/products";
import { pl, shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

const steps = ["Dane", "Dostawa", "Płatność", "Gotowe"];
const titles = ["Twoje dane", "Dostawa", "Płatność", "Dziękujemy za zamówienie"];
const DONE = 3;

const empty: Details = { name: "", email: "", phone: "", street: "", postcode: "", city: "", locker: "" };
const example: Details = {
  name: "Jan Kowalski",
  email: "jan.kowalski@poczta.example",
  phone: "000 000 000",
  street: "ul. Przykładowa 1",
  postcode: "00-000",
  city: "Warszawa",
  locker: "WAW00A",
};

/** Co klient widzi, gdy udawany bank „myśli”. */
const waiting: Record<PaymentId, string> = {
  blik: "Potwierdź płatność w aplikacji banku",
  karta: "Łączymy się z bankiem",
  pobranie: "Zapisujemy zamówienie",
};
const BANK_DELAY = 2500;

export function Checkout({
  cart,
  open,
  onClose,
  onOrdered,
}: {
  cart: Cart;
  open: boolean;
  onClose: () => void;
  onOrdered: () => void;
}) {
  const [form, setForm] = useState(0);
  const [details, setDetails] = useState(empty);
  const [delivery, setDelivery] = useState<DeliveryId>("kurier");
  const [payment, setPayment] = useState<PaymentId>("blik");
  const [failed, setFailed] = useState(false);
  const [paying, startPaying] = useTransition();
  /** Złożone zamówienie. Koszyk jest już wtedy pusty, więc podsumowanie bierze produkty stąd. */
  const [placed, setPlaced] = useState<{ id: number; lines: OrderLine[] } | null>(null);

  // Ponowne otwarcie to nowe zamówienie, więc stare potwierdzenie znika. Wpisane dane zostają.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPlaced(null);
  }

  const step = placed ? DONE : form;
  const lines = placed?.lines ?? cartLines(cart);
  const total = linesTotal(lines) + deliveries[delivery].price;

  // Po zmianie etapu fokus idzie na nowy tytuł, więc czytnik ekranu go czyta, a okno przewija się na górę.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), [step, paying]);

  const pay = () => {
    setFailed(false);
    startPaying(async () => {
      // Kod BLIK i dane karty nie opuszczają przeglądarki, na serwer idzie tylko wybrany sposób płatności.
      const [id] = await Promise.all([
        placeOrder({ details, delivery, payment, cart, total }).catch(() => null),
        payment !== "pobranie" && new Promise((done) => setTimeout(done, BANK_DELAY)),
      ]);
      if (id === null) return setFailed(true);
      setPlaced({ id, lines });
      setForm(0);
      onOrdered();
    });
  };

  const field = (name: Detail) => ({
    name,
    value: details[name],
    onValueChange: (value: string) => setDetails((d) => ({ ...d, [name]: value })),
    validate: (value: string) => check(name, value),
  });
  const back = (
    <Button variant="outline" size="xl" onClick={() => setForm(form - 1)}>
      Wstecz
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !paying && onClose()}>
      <DialogContent
        initialFocus={title}
        showCloseButton={!paying}
        className="max-h-dvh gap-0 overflow-y-auto p-0 text-base max-sm:h-dvh max-sm:max-w-none max-sm:content-start max-sm:rounded-none sm:max-h-[calc(100dvh-2rem)] sm:max-w-4xl sm:rounded-2xl md:grid-cols-[1fr_20rem]"
      >
        <div className="flex flex-col p-5 sm:p-8 md:min-h-[37rem]">
          <Progress step={step} />
          <DialogTitle ref={title} tabIndex={-1} className="mt-8 text-2xl leading-tight outline-none sm:text-3xl">
            {titles[step]}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Etap {step + 1} z {steps.length}: {steps[step]}
          </DialogDescription>

          {paying ? (
            <div role="status" className="grid flex-1 place-content-center justify-items-center gap-4 py-16 text-center">
              <LoaderCircleIcon aria-hidden className="size-10 animate-spin text-primary" />
              <p className="text-xl font-medium">{waiting[payment]}</p>
              {payment !== "pobranie" && (
                <p className="text-muted-foreground">To tylko pokaz, potwierdzi się samo.</p>
              )}
            </div>
          ) : step === 0 ? (
            <Form key="dane" onFormSubmit={() => setForm(1)} className={formLayout}>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-muted p-4 max-sm:flex-col max-sm:items-start">
                <p>Wersja pokazowa. Nie wpisuj prawdziwych danych.</p>
                <Button variant="outline" className="h-10 px-4 text-base" onClick={() => setDetails(example)}>
                  Wstaw przykładowe
                </Button>
              </div>
              <Field label="Imię i nazwisko" autoComplete="name" {...field("name")} />
              <Field label="E-mail" inputMode="email" autoComplete="email" {...field("email")} />
              <Field label="Telefon" inputMode="tel" autoComplete="tel" hint="Dla kuriera albo automatu." {...field("phone")} />
              <Actions>
                <Button type="submit" size="xl">
                  Dalej
                </Button>
              </Actions>
            </Form>
          ) : step === 1 ? (
            <Form key="dostawa" onFormSubmit={() => setForm(2)} className={formLayout}>
              <Choice label="Sposób dostawy" name="delivery" options={deliveries} value={delivery} onChange={setDelivery} />
              {delivery === "kurier" && (
                <div className="grid gap-5 sm:grid-cols-[8rem_1fr]">
                  <Field label="Ulica i numer" autoComplete="street-address" className="sm:col-span-2" {...field("street")} />
                  <Field label="Kod" inputMode="numeric" autoComplete="postal-code" placeholder="00-000" {...field("postcode")} />
                  <Field label="Miejscowość" autoComplete="address-level2" {...field("city")} />
                </div>
              )}
              {delivery === "automat" && (
                <Field label="Kod automatu" autoCapitalize="characters" placeholder="WAW00A" {...field("locker")} />
              )}
              <Actions>
                {back}
                <Button type="submit" size="xl">
                  Dalej
                </Button>
              </Actions>
            </Form>
          ) : step === 2 ? (
            <Form key="platnosc" onFormSubmit={pay} className={formLayout}>
              {failed && (
                <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-destructive">
                  Nie udało się złożyć zamówienia i&nbsp;nic nie zostało pobrane. Spróbuj ponownie za chwilę.
                </p>
              )}
              <Choice label="Sposób płatności" name="payment" options={payments} value={payment} onChange={setPayment} />
              {payment === "blik" && (
                <Field
                  label="Kod BLIK"
                  name="blik"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={7}
                  placeholder="000 000"
                  hint="Płatność jest udawana, więc wpisz dowolne 6 cyfr."
                  validate={(v) => (/^\d{6}$/.test(v.replace(/\s/g, "")) ? null : "Wpisz 6 cyfr.")}
                />
              )}
              {payment === "karta" && (
                <div className="grid grid-cols-2 gap-5">
                  <Field
                    label="Numer karty"
                    name="card"
                    readOnly
                    value="4242 4242 4242 4242"
                    hint="Karta testowa, wpisana na stałe. Prawdziwej nie potrzebujemy."
                    className="col-span-2"
                  />
                  <Field label="Ważna do" name="expiry" readOnly value="12/30" />
                  <Field label="CVC" name="cvc" readOnly value="123" />
                </div>
              )}
              <Summary lines={lines} delivery={delivery} total={total} className="rounded-xl bg-muted p-4 md:hidden" />
              <Actions>
                {back}
                <Button type="submit" size="xl">
                  {payment === "pobranie" ? "Zamawiam za" : "Zamawiam i płacę"} {formatPrice(total)}
                </Button>
              </Actions>
            </Form>
          ) : (
            placed && (
              <div className="mt-6 flex flex-1 flex-col">
                <span className="grid size-14 place-items-center rounded-full bg-green-600 text-white motion-safe:animate-in motion-safe:zoom-in-50">
                  <CheckIcon aria-hidden strokeWidth={2.5} className="size-7" />
                </span>
                <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-[auto_1fr] [&_dt]:text-muted-foreground">
                  <dt>Numer</dt>
                  <dd className="font-medium">{orderNumber(placed.id)}</dd>
                  <dt>Płatność</dt>
                  <dd>
                    {formatPrice(total)}, {payment === "pobranie" ? "przy odbiorze" : "opłacone"}
                  </dd>
                  <dt>Dostawa</dt>
                  <dd>
                    {deliveries[delivery].name}
                    <span className="block text-muted-foreground">
                      {delivery === "kurier"
                        ? `${details.street}, ${details.postcode} ${details.city}`
                        : delivery === "automat"
                          ? details.locker.toUpperCase()
                          : shop.street}
                    </span>
                  </dd>
                </dl>
                <p className="mt-6 rounded-xl bg-muted p-4">
                  Zamówienie jest zapisane, ale to wersja pokazowa: nic nie zapłacisz i&nbsp;nic nie wyślemy.
                </p>
                <Actions>
                  <Link href="/panel" onClick={onClose} className={cn(buttonVariants({ variant: "outline", size: "xl" }))}>
                    Zobacz w&nbsp;panelu
                  </Link>
                  <Button size="xl" onClick={onClose}>
                    Wróć do zakupów
                  </Button>
                </Actions>
              </div>
            )
          )}
        </div>
        <Summary lines={lines} delivery={delivery} total={total} className="bg-muted p-8 max-md:hidden" />
      </DialogContent>
    </Dialog>
  );
}

const formLayout = "mt-6 flex flex-1 flex-col gap-5";

function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-auto flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">{children}</div>;
}

/** Kwadraty jak pola lutownicze z logo. Kreska między nimi wypełnia się po ukończeniu etapu. */
function Progress({ step }: { step: number }) {
  return (
    <ol aria-label="Etapy zamówienia" className="flex items-center gap-2 pr-8 sm:gap-3 md:pr-0">
      {steps.map((name, i) => {
        const done = i < step || step === DONE;
        return (
          <li
            key={name}
            aria-current={i === step ? "step" : undefined}
            className="flex items-center gap-2 not-last:grow sm:gap-3"
          >
            <span
              aria-hidden
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-sm text-sm font-medium transition-colors duration-300",
                i <= step ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground",
                i === step && "ring-4 ring-primary/20",
              )}
            >
              {done ? <CheckIcon strokeWidth={3} className="size-4" /> : i + 1}
            </span>
            <span className={cn("text-sm", i === step ? "font-medium" : "text-muted-foreground max-sm:sr-only")}>
              {name}
              {done && <span className="sr-only">, ukończony</span>}
            </span>
            {i < DONE && (
              <span aria-hidden className="h-0.5 min-w-3 flex-1 overflow-hidden rounded-full bg-secondary">
                <span
                  className={cn(
                    "block h-full origin-left bg-primary transition-transform duration-500 motion-reduce:transition-none",
                    i >= step && "scale-x-0",
                  )}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Choice<Id extends string>({
  label,
  name,
  options,
  value,
  onChange,
}: {
  label: string;
  name: string;
  options: Record<Id, { name: string; note: string; price?: number }>;
  value: Id;
  onChange: (id: Id) => void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">{label}</legend>
      {(Object.keys(options) as Id[]).map((id) => {
        const { name: title, note, price } = options[id];
        return (
          <label
            key={id}
            className="flex cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-muted has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={id}
              checked={value === id}
              onChange={() => onChange(id)}
              className="size-5 shrink-0 cursor-pointer accent-primary outline-none"
            />
            <span className="flex-1">
              <span className="block font-medium">{title}</span>
              <span className="block text-sm text-muted-foreground">{pl(note)}</span>
            </span>
            {price !== undefined && <span className="font-medium">{formatPrice(price)}</span>}
          </label>
        );
      })}
    </fieldset>
  );
}

function Summary({
  lines,
  delivery,
  total,
  className,
}: {
  lines: OrderLine[];
  delivery: DeliveryId;
  total: number;
  className?: string;
}) {
  return (
    <section aria-label="Podsumowanie" className={className}>
      <h3 className="text-lg">W&nbsp;zamówieniu</h3>
      <ul className="mt-4 grid gap-4">
        {lines.map((l) => (
          <li key={l.id} className="flex items-center gap-3">
            <Image src={photo(l)} alt="" width={56} height={56} className="rounded-lg bg-tile" />
            <span className="min-w-0 flex-1 text-sm">
              <span className="block font-medium">{pl(l.name)}</span>
              <span className="text-muted-foreground">
                {l.quantity} × {formatPrice(l.price)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-5 grid grid-cols-[1fr_auto] gap-y-2 border-t pt-4">
        <dt className="text-muted-foreground">Dostawa</dt>
        <dd className="text-right">{formatPrice(deliveries[delivery].price)}</dd>
        <dt className="text-lg font-semibold">Razem</dt>
        <dd className="text-right text-lg font-semibold">{formatPrice(total)}</dd>
      </dl>
    </section>
  );
}
