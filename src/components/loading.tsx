import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Szary układ strony na czas wczytywania. Czytnik ekranu słyszy tylko krótki komunikat. */
export function Loading({ children }: { children: ReactNode }) {
  return (
    <>
      <p role="status" className="sr-only">
        Ładowanie…
      </p>
      <div aria-hidden>{children}</div>
    </>
  );
}

/** Miejsce na wiersz tekstu. Z klasami rozmiaru prawdziwego tekstu ma dokładnie jego wysokość. */
export function Line({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-[1lh] max-w-full items-center", className)}>
      <Skeleton className="h-[0.7em] w-full" />
    </div>
  );
}
