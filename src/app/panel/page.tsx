import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Orders } from "@/components/orders";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Panel admina" };

export default function PanelPage() {
  return (
    <div className="wrap py-8 lg:py-14">
      <Suspense fallback={<p className="text-muted-foreground">Ładowanie panelu…</p>}>
        <Panel />
      </Suspense>
    </div>
  );
}

async function Panel() {
  const user = await getUser();
  if (!user) redirect("/logowanie");
  if (user.role !== "admin") redirect("/profil");

  return (
    <>
      <h1 className="text-4xl lg:text-[3.25rem]">Panel admina</h1>
      <p className="mt-4 text-lg text-muted-foreground">Zamówienia wszystkich klientów.</p>
      <Orders of="everyone" />
    </>
  );
}
