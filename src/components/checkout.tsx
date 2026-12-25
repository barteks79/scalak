"use client";

import { Form } from "@base-ui/react/form";
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { placeOrder } from "@/app/actions";
import { Choice } from "@/components/choice";
import { ConfirmDialog, useUnsentWarning } from "@/components/confirm-dialog";
import { Field } from "@/components/field";
import { LimitDialog } from "@/components/limit-dialog";
import { LoginForm } from "@/components/login-form";
import { SuccessMark } from "@/components/success-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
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
import { formatPrice, photo, type Variant } from "@/lib/products";
import { pl, shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

const steps = ["Konto", "Dane", "Dostawa", "Płatność", "Gotowe"];
const titles = ["Zaloguj się, żeby zamówić", "Twoje dane", "Dostawa", "Płatność", "Dziękujemy za zamówienie"];
const DONE = 4;

const empty: Details = { name: "", email: "", phone: "", street: "", postcode: "", city: "", locker: "" };
const example = {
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
  variants,
  open,
  onClose,
  onOrdered,
}: {
  cart: Cart;
  variants: Variant[];
  open: boolean;
  onClose: () => void;
  onOrdered: () => void;
}) {
  const { data: session, refetch: refetchSession } = authClient.useSession();
  const user = session?.user;
  const [form, setForm] = useState(1);
  const [details, setDetails] = useState(empty);
  const [delivery, setDelivery] = useState<DeliveryId>("kurier");
  const [payment, setPayment] = useState<PaymentId>("blik");
  const [changed, setChanged] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState<"changed" | "error" | null>(null);
  const [full, setFull] = useState<number | null>(null);
  const [paying, startPaying] = useTransition();
  /** Złożone zamówienie. Koszyk jest już wtedy pusty, więc podsumowanie bierze produkty stąd. */
  const [placed, setPlaced] = useState<{ id: number; lines: OrderLine[] } | null>(null);

  // Ponowne otwarcie to nowe zamówienie, więc stare potwierdzenie znika. Wpisane dane zostają.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setPlaced(null);
  }

  // Imię i e-mail są z konta. Inna osoba zaczyna od nowa, a ta sama po wygaśnięciu sesji wraca tam, gdzie była.
  const [buyer, setBuyer] = useState<string>();
  if (user && user.id !== buyer) {
    setBuyer(user.id);
    setForm(1);
    setChanged(false);
    setDetails({ ...empty, name: user.name, email: user.email });
  }

  const step = placed ? DONE : user ? form : 0;
  const lines = placed?.lines ?? cartLines(cart, variants);
  const total = linesTotal(lines) + deliveries[delivery].price;
  const unsent = !placed && (changed || form > 1);
  useUnsentWarning(open && unsent);

  // Po zmianie etapu fokus idzie na nowy tytuł, więc czytnik ekranu go czyta, a okno przewija się na górę.
  const title = useRef<HTMLHeadingElement>(null);
  // Okno z limitem otwiera się tuż przed końcem płatności, więc wtedy tytuł nie może zabrać mu fokusu.
  useEffect(() => {
    if (full === null) title.current?.focus();
  }, [step, paying, full]);

  const pay = (makeRoom = false) => {
    setFailed(null);
    startPaying(async () => {
      // Kod BLIK i dane karty nie opuszczają przeglądarki, na serwer idzie tylko wybrany sposób płatności.
      if (payment !== "pobranie" && !makeRoom) await new Promise((done) => setTimeout(done, BANK_DELAY));
      const id = await placeOrder({ details, delivery, payment, cart, total }, makeRoom).catch(() => null);
      if (id !== null && typeof id === "object") return setFull(id.full);
      if (typeof id !== "number") {
        setFailed(id ?? "error");
        // Powodem może być wygasła sesja. Wtedy okno samo wraca do logowania.
        return refetchSession();
      }
      setPlaced({ id, lines });
      setForm(1);
      setChanged(false);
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
    <Dialog open={open} onOpenChange={(next) => !next && !paying && (unsent ? setLeaving(true) : onClose())}>
      <DialogContent
        onChange={() => setChanged(true)}
        initialFocus={title}
        showCloseButton={!paying}
        className="max-h-dvh gap-0 overflow-y-auto p-0 text-base max-sm:h-dvh max-sm:max-w-none max-sm:content-start max-sm:rounded-none sm:max-h-[calc(100dvh-2rem)] sm:max-w-[60rem] sm:rounded-2xl md:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <div className="flex flex-col p-5 sm:p-8 md:min-h-[37rem]">
          <Progress step={step} />
          <DialogTitle ref={title} tabIndex={-1} className="mt-8 text-2xl leading-tight outline-none sm:text-3xl">
            {titles[step]}
            {step === DONE && <SuccessMark />}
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
            <div className="mt-6">
              <LoginForm stay />
            </div>
          ) : step === 1 ? (
            <Form key="dane" onFormSubmit={() => setForm(2)} className={formLayout}>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-muted p-4 max-sm:flex-col max-sm:items-start">
                <p>Wersja pokazowa. Nie wpisuj prawdziwych danych.</p>
                <Button
                  variant="outline"
                  className="h-10 px-4 text-base"
                  onClick={() => {
                    setDetails((d) => ({ ...d, ...example }));
                    setChanged(true);
                  }}
                >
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
          ) : step === 2 ? (
            <Form key="dostawa" onFormSubmit={() => setForm(3)} className={formLayout}>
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
          ) : step === 3 ? (
            <Form key="platnosc" onFormSubmit={() => pay()} className={formLayout}>
              {failed && (
                <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-destructive">
                  {failed === "error"
                    ? "Nie udało się złożyć zamówienia i nic nie zostało pobrane. Spróbuj ponownie za chwilę."
                    : lines.length > 0
                      ? "Cena albo dostępność właśnie się zmieniła. Sprawdź podsumowanie i zamów ponownie."
                      : "Ostatnie sztuki właśnie się sprzedały, więc koszyk jest pusty. Nic nie zostało pobrane."}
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
                <Button type="submit" size="xl" disabled={lines.length === 0}>
                  {payment === "pobranie" ? "Zamawiam za" : "Zamawiam i płacę"} {formatPrice(total)}
                </Button>
              </Actions>
            </Form>
          ) : (
            placed && (
              <div className="mt-6 flex flex-1 flex-col">
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-[auto_1fr] [&_dt]:text-muted-foreground">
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
                  <Link href="/profil" onClick={onClose} className={cn(buttonVariants({ variant: "outline", size: "xl" }))}>
                    Zobacz w&nbsp;profilu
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
      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        onConfirm={onClose}
        title="Przerwać zamówienie?"
        description="Nie zostało jeszcze złożone. Koszyk się nie zmieni, a wpisane dane poczekają, dopóki nie odświeżysz strony."
        keep="Wróć do zamówienia"
        confirm="Przerwij"
      />
      <LimitDialog full={full} what="changes" confirm="Usuń i zamów" onClose={() => setFull(null)} onConfirm={() => pay(true)} />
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
    <ol aria-label="Etapy zamówienia" className="flex items-center gap-2 pr-8 md:pr-0">
      {steps.map((name, i) => {
        const done = i < step || step === DONE;
        return (
          <li
            key={name}
            aria-current={i === step ? "step" : undefined}
            className="flex items-center gap-2 not-last:grow"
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
            {/* Na najwęższych telefonach nazwa się nie mieści, a etap i tak nazywa tytuł pod paskiem. */}
            <span className={cn("text-sm", i === step ? "font-medium max-[24rem]:sr-only" : "text-muted-foreground max-lg:sr-only")}>
              {name}
              {done && <span className="sr-only">, ukończony</span>}
            </span>
            {i < DONE && (
              <span aria-hidden className="h-0.5 min-w-2 flex-1 overflow-hidden rounded-full bg-secondary">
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
