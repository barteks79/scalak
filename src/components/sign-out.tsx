"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOut() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="xl"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut();
          // Pełne wczytanie usuwa z pamięci profil i dane z okna zamówienia, a serwer sam przenosi do logowania.
          location.reload();
        })
      }
    >
      Wyloguj się
    </Button>
  );
}
