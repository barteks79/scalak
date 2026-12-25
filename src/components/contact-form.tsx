"use client";

import { Form } from "@base-ui/react/form";
import { LoaderCircleIcon } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { sendMessage } from "@/app/actions";
import { useUnsentWarning } from "@/components/confirm-dialog";
import { Field } from "@/components/field";
import { LimitDialog } from "@/components/limit-dialog";
import { SuccessMark } from "@/components/success-mark";
import { Button, buttonVariants } from "@/components/ui/button";
import { dissolve } from "@/lib/dissolve";
import { checkBody } from "@/lib/message";
import { check } from "@/lib/order";
import { cn } from "@/lib/utils";

type Values = { first: string; last: string; email: string; body: string };

/** Po wejściu na miejsce formularza kolejne wiersze pojawiają się jeden po drugim. */
const enter =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 motion-safe:fill-mode-backwards";

/** `children` to nagłówek sekcji. Po wysłaniu znika razem z formularzem, a na ich miejscu staje podziękowanie. */
export function ContactForm({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<"sent" | "failed" | null>(null);
  const [full, setFull] = useState<{ remove: number; values: Values } | null>(null);
  const [sending, startSending] = useTransition();
  // Przejście na inną podstronę zachowuje tekst (cacheComponents), więc pyta tylko przeglądarka przed odświeżeniem.
  const [changed, setChanged] = useState(false);
  useUnsentWarning(changed);
  const column = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const thanks = useRef<HTMLDivElement>(null);

  const send = (values: Values, makeRoom = false) => {
    const { first, last, email, body } = values;
    setResult(null);
    // Next 16.5 po akcji spod „/#kontakt” szuka tej kotwicy także na następnej stronie i nie przewija jej na górę.
    history.replaceState(null, "", location.pathname + location.search);
    startSending(async () => {
      const saved = await sendMessage({ name: `${first.trim()} ${last.trim()}`, email, body }, makeRoom).catch(() => false);
      if (typeof saved === "object") return setFull({ remove: saved.full, values });
      if (!saved) return setResult("failed");
      setChanged(false);
      await thank();
    });
  };

  const thank = async () => {
    const box = column.current;
    if (!box || !content.current || !canvas.current) return;
    // Na telefonie przycisk jest daleko pod początkiem sekcji, więc strona jedzie w górę razem z falą.
    if (box.getBoundingClientRect().top < 110) box.scrollIntoView();
    await dissolve(content.current, canvas.current);
    const height = box.offsetHeight;
    flushSync(() => setResult("sent"));
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      box.animate({ height: [`${height}px`, `${box.offsetHeight}px`] }, { duration: 600, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    // Formularz zniknął razem z fokusem, więc fokus idzie na tytuł, a czytnik ekranu go czyta.
    thanks.current?.querySelector("h2")?.focus({ preventScroll: true });
    thanks.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div ref={column} className="relative flex scroll-mt-32 flex-col lg:py-6">
      {result === "sent" ? (
        // Osobne klucze, bo inaczej podziękowanie dostaje ten sam element, razem z maską, która wymazała formularz.
        <div key="thanks" ref={thanks} className="relative z-1 scroll-mt-32 scroll-mb-6 lg:my-auto">
          <h2 tabIndex={-1} className={cn(enter, "text-2xl outline-none sm:text-3xl xl:text-4xl")}>
            Dziękujemy za wiadomość
            <SuccessMark />
          </h2>
          <p className={cn(enter, "mt-3 max-w-[42ch] text-lg text-muted-foreground motion-safe:delay-100")}>
            Jest zapisana, ale to wersja pokazowa, więc nikt na nią nie odpisze. Zobaczysz ją w&nbsp;panelu admina.
          </p>
          <div className={cn(enter, "mt-7 flex flex-wrap gap-3 motion-safe:delay-200")}>
            <Link href="/panel/wiadomosci" className={cn(buttonVariants({ size: "xl" }))}>
              Zobacz w&nbsp;panelu
            </Link>
            <Button variant="outline" size="xl" onClick={() => setResult(null)}>
              Napisz kolejną
            </Button>
          </div>
        </div>
      ) : (
        <div key="form" ref={content} className="motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in">
          {children}
          <Form<Values> onFormSubmit={(values) => send(values)} onChange={() => setChanged(true)} className="grid gap-5 lg:gap-6">
            {/* Imię i nazwisko zapisują się razem, a serwer przyjmuje do 100 znaków, stąd 49 na każde. */}
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <Field
                label="Imię"
                name="first"
                placeholder="Anna"
                autoComplete="given-name"
                maxLength={49}
                validate={(v) => check("name", `${v} -`) && "Wpisz imię."}
              />
              <Field
                label="Nazwisko"
                name="last"
                placeholder="Nowak"
                autoComplete="family-name"
                maxLength={49}
                validate={(v) => check("name", `- ${v}`) && "Wpisz nazwisko."}
              />
            </div>
            <Field
              label="E-mail"
              name="email"
              placeholder="anna@poczta.example"
              inputMode="email"
              autoComplete="email"
              validate={(v) => check("email", v)}
            />
            <Field
              label="Wiadomość"
              name="body"
              placeholder="Opisz usterkę albo zadaj pytanie"
              render={<textarea rows={6} className="resize-none overflow-x-hidden [scrollbar-width:none]" />}
              hint="Wersja pokazowa. Nie wpisuj prawdziwych danych."
              validate={checkBody}
            />
            <Button type="submit" size="xl" disabled={sending} className="w-full">
              {sending && <LoaderCircleIcon aria-hidden className="animate-spin" />}
              Wyślij wiadomość
            </Button>
            <p role="alert" className="text-destructive empty:hidden">
              {result === "failed" && "Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę."}
            </p>
          </Form>
        </div>
      )}
      <LimitDialog
        full={full?.remove ?? null}
        what="messages"
        confirm="Usuń i wyślij"
        onClose={() => setFull(null)}
        onConfirm={() => full && send(full.values, true)}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute top-0 -left-4 h-full w-[calc(100%+2rem)] lg:-left-14 lg:w-[calc(100%+7rem)]"
      />
    </div>
  );
}
