import type { Metadata } from "next";
import { Dots } from "@/components/dots";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Logowanie" };

export default function LoginPage() {
  return (
    <div className="wrap relative py-8 lg:py-20">
      <Dots t={1} className="absolute inset-y-0 right-0 h-full w-1/2 max-lg:hidden" />
      <div className="relative max-w-md">
        <h1 className="text-4xl lg:text-[3.25rem]">Logowanie</h1>
        <p className="mt-4 mb-8 text-lg text-muted-foreground">Panel z&nbsp;zamówieniami dla obsługi sklepu.</p>
        <p className="mb-6 rounded-xl bg-muted p-4">
          <strong className="font-medium">To konto pokazowe.</strong> Dane są już wpisane, wystarczy kliknąć „Zaloguj
          się”.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
