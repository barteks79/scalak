"use client";

import { Form } from "@base-ui/react/form";
import { LoaderCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Choice } from "@/components/choice";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { demoAccounts, roles, type Role } from "@/lib/accounts";
import { authClient } from "@/lib/auth-client";

const messages: Record<number, string> = {
  401: "Nieprawidłowy e-mail lub hasło.",
  429: "Za dużo prób. Odczekaj chwilę i spróbuj ponownie.",
};

/** Po zalogowaniu przenosi do panelu albo profilu. Ze `stay` zostaje tam, gdzie jest, np. w oknie zamówienia. */
export function LoginForm({ stay = false, onChoose }: { stay?: boolean; onChoose?: (role: Role) => void }) {
  const router = useRouter();
  const [{ email, password }, setLogin] = useState(demoAccounts.customer);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const chosen = (Object.keys(demoAccounts) as Role[]).find(
    (role) => demoAccounts[role].email === email && demoAccounts[role].password === password,
  );

  const signIn = () => {
    setProblem(null);
    startTransition(async () => {
      const { data, error } = await authClient.signIn
        .email({ email, password })
        .catch(() => ({ data: null, error: { status: 0 } }));
      if (error) return setProblem(messages[error.status] ?? "Logowanie chwilowo nie działa. Spróbuj ponownie za chwilę.");
      if (!stay) router.push(data?.user.role === "admin" ? "/panel" : "/profil");
    });
  };

  return (
    <Form onFormSubmit={signIn} className="grid gap-5">
      <div className="grid gap-3">
        <p>
          <strong className="font-medium">To konta pokazowe.</strong> Wybierz jedno, a&nbsp;dane wpiszą się same.
        </p>
        <Choice
          label="Konto pokazowe"
          name="account"
          options={roles}
          value={chosen}
          onChange={(role) => {
            setLogin(demoAccounts[role]);
            onChoose?.(role);
          }}
        />
      </div>
      <Field
        label="E-mail"
        name="email"
        inputMode="email"
        autoComplete="username"
        value={email}
        onValueChange={(value) => setLogin((l) => ({ ...l, email: value }))}
        validate={(v) => (v.trim() ? null : "Wpisz e-mail.")}
      />
      <Field
        label="Hasło"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        onValueChange={(value) => setLogin((l) => ({ ...l, password: value }))}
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
