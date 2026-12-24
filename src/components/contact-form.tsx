"use client";

import { Form } from "@base-ui/react/form";
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { sendMessage } from "@/app/actions";
import { Field } from "@/components/field";
import { Button, buttonVariants } from "@/components/ui/button";
import { checkBody } from "@/lib/message";
import { check } from "@/lib/order";
import { cn } from "@/lib/utils";

type Values = { first: string; last: string; email: string; body: string };

export function ContactForm() {
  const [result, setResult] = useState<"sent" | "failed" | null>(null);
  const [sending, startSending] = useTransition();

  const send = ({ first, last, email, body }: Values) => {
    setResult(null);
    // Next 16.5 po akcji spod „/#kontakt” szuka tej kotwicy także na następnej stronie i nie przewija jej na górę.
    history.replaceState(null, "", location.pathname + location.search);
    startSending(async () => {
      const saved = await sendMessage({ name: `${first.trim()} ${last.trim()}`, email, body }).catch(() => false);
      setResult(saved ? "sent" : "failed");
    });
  };

  if (result === "sent")
    return (
      <div className="flex flex-col items-start">
        <span className="grid size-14 place-items-center rounded-full bg-green-600 text-white motion-safe:animate-in motion-safe:zoom-in-50">
          <CheckIcon aria-hidden strokeWidth={2.5} className="size-7" />
        </span>
        {/* Formularz zniknął razem z fokusem, więc fokus idzie na tytuł, a czytnik ekranu go czyta. */}
        <h3 ref={(title) => title?.focus()} tabIndex={-1} className="mt-5 text-2xl outline-none">
          Dziękujemy za wiadomość
        </h3>
        <p className="mt-2 max-w-[46ch] text-muted-foreground">
          Jest zapisana, ale to wersja pokazowa, więc nikt na nią nie odpisze. Zobaczysz ją w&nbsp;panelu admina.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/panel/wiadomosci" className={cn(buttonVariants({ size: "xl" }))}>
            Zobacz w&nbsp;panelu
          </Link>
          <Button variant="outline" size="xl" onClick={() => setResult(null)}>
            Napisz kolejną
          </Button>
        </div>
      </div>
    );

  return (
    <Form<Values> onFormSubmit={send} className="grid gap-5 lg:gap-6">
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
  );
}
