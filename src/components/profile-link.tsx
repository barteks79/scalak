"use client";

import { UserIcon } from "lucide-react";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { ViewLink } from "@/components/view-switch";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function ProfileLink() {
  const { data: session, isPending } = authClient.useSession();
  // Podpis czeka na pierwszą odpowiedź serwera, żeby zalogowanej osobie nie mignęło „Zaloguj się”.
  const [known, setKnown] = useState(false);
  if (!isPending && !known) setKnown(true);

  return (
    <ViewLink
      href={session || !known ? "/profil" : "/logowanie"}
      className={cn(
        buttonVariants({ variant: "secondary", size: "xl" }),
        "h-11 rounded-lg px-3.5 text-[0.9375rem] md:h-10",
      )}
    >
      <UserIcon aria-hidden />
      <span className={cn("max-sm:sr-only md:max-lg:sr-only", !known && "opacity-0")}>
        {session ? "Profil" : "Zaloguj się"}
      </span>
    </ViewLink>
  );
}
