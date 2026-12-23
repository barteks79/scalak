"use client";

import { Form } from "@base-ui/react/form";
import { LoaderCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { demoAdmin } from "@/lib/demo-admin";

const messages: Record<number, string> = {
  401: "Nieprawidłowy e-mail lub hasło.",
  429: "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.",
};

export function LoginForm() {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const signIn = ({ email, password }: { email: string; password: string }) => {
    setProblem(null);
    startTransition(async () => {
      const { error } = await authClient.signIn.email({ email, password }).catch(() => ({ error: { status: 0 } }));
      if (error) setProblem(messages[error.status] ?? "Logowanie chwilowo nie działa. Spróbuj ponownie za chwilę.");
      else router.push("/panel");
    });
  };

  return (
    <Form onFormSubmit={signIn} className="grid gap-5">
      <Field
        label="E-mail"
        name="email"
        inputMode="email"
        autoComplete="username"
        defaultValue={demoAdmin.email}
        validate={(v) => (v.trim() ? null : "Wpisz e-mail.")}
      />
      <Field
        label="Hasło"
        name="password"
        type="password"
        autoComplete="current-password"
        defaultValue={demoAdmin.password}
        validate={(v) => (v ? null : "Wpisz hasło.")}
      />
      <Button type="submit" size="xl" disabled={pending}>
        {pending && <LoaderCircleIcon aria-hidden className="animate-spin" />}
        Zaloguj się
      </Button>
      <p role="alert" className="text-destructive empty:hidden">
        {problem}
      </p>
    </Form>
  );
}
