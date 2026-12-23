import type { Metadata } from "next";
import { Dots } from "@/components/dots";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Logowanie" };

export default function LoginPage() {
  return (
    <div className="relative">
      {/* Jak w hero: kropki wychodzą do 120 px poza wrapper i zanikają z każdej strony. */}
      <Dots
        t={1}
        className="absolute inset-y-0 left-1/2 h-full w-[min(50%,45rem)] mask-y-from-70% mask-r-from-70% mask-l-from-60% max-lg:hidden"
      />
      <div className="wrap relative py-8 lg:py-20">
        <div className="max-w-md">
          <h1 className="text-4xl lg:text-[3.25rem]">Logowanie</h1>
          <p className="mt-4 mb-8 text-lg text-muted-foreground">Po zalogowaniu zamówisz akcesoria i&nbsp;zobaczysz swoje zamówienia.</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
