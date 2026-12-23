import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Orders } from "@/components/orders";
import { SignOut } from "@/components/sign-out";
import { buttonVariants } from "@/components/ui/button";
import { orders } from "@/db/schema";
import { roles } from "@/lib/accounts";
import { getUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Profil" };

export default function ProfilePage({ searchParams }: PageProps<"/profil">) {
  return (
    <div className="wrap py-8 lg:py-14">
      <Suspense fallback={<p className="text-muted-foreground">Ładowanie profilu…</p>}>
        <Profile searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Profile({ searchParams }: Pick<PageProps<"/profil">, "searchParams">) {
  const user = await getUser();
  if (!user) redirect("/logowanie");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl lg:text-[3.25rem]">{user.name}</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            {roles[user.role].name}, {user.email}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user.role === "admin" && (
            <Link href="/panel" className={cn(buttonVariants({ size: "xl" }))}>
              Panel admina
            </Link>
          )}
          <SignOut />
        </div>
      </div>
      <h2 className="mt-12 text-2xl lg:text-3xl">Twoje zamówienia</h2>
      <Orders
        where={eq(orders.userId, user.id)}
        page={(await searchParams).strona}
        href={(page) => `/profil?strona=${page}`}
        empty="Nie ma jeszcze zamówień. Złóż pierwsze w sklepie."
      />
    </>
  );
}
