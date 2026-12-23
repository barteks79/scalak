import type { Metadata } from "next";
import { Dots } from "@/components/dots";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Logowanie" };

export default function LoginPage() {
  return (
    <div className="relative">
      {/* Jak w hero: kropki zanikają z każdej strony. Zaczynają się za formularzem, a kończą do 120 px poza wrapperem. */}
      <div className="absolute inset-y-0 right-[max(0px,50%-45rem)] left-[max(29.5rem,50%-8rem)] max-lg:hidden">
        <Dots t={1} start={-0.35} className="size-full mask-y-from-70% mask-r-from-70% mask-l-from-75%" />
      </div>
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
