import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOut } from "@/components/sign-out";
import { auth } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel" };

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
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/logowanie");

  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div>
        <h1 className="text-4xl lg:text-[3.25rem]">Panel</h1>
        <p className="mt-4 text-lg text-muted-foreground">Zalogowano jako {session.user.email}.</p>
      </div>
      <SignOut />
    </div>
  );
}
