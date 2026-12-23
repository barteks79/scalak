import type { Metadata } from "next";
import { LoginScene } from "@/components/login-scene";

export const metadata: Metadata = { title: "Logowanie" };

export default function LoginPage() {
  return (
    <LoginScene>
      <h1 className="text-4xl lg:text-[3.25rem]">Logowanie</h1>
      <p className="mt-4 mb-8 text-lg text-muted-foreground">Po zalogowaniu zamówisz akcesoria i&nbsp;zobaczysz swoje zamówienia.</p>
    </LoginScene>
  );
}
