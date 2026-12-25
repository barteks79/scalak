"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { plural } from "@/lib/products";

const texts = {
  changes: {
    title: "Skończyło się miejsce na zmiany",
    oldest: (n: number) => plural(n, "najstarszą zmianę", `${n} najstarsze zmiany`, `${n} najstarszych zmian`),
    after: "żeby zapisać nową. Najpierw znikają Twoje zamówienia, potem zmiany statusów.",
  },
  messages: {
    title: "Skończyło się miejsce na wiadomości",
    oldest: (n: number) => plural(n, "najstarszą wiadomość", `${n} najstarsze wiadomości`, `${n} najstarszych wiadomości`),
    after: "żeby wysłać nową.",
  },
};

/** Ciasteczka gościa są pełne. `full` to liczba najstarszych wpisów do usunięcia albo null, gdy miejsca nie brakuje. */
export function LimitDialog({
  full,
  what,
  confirm,
  onClose,
  onConfirm,
}: {
  full: number | null;
  what: keyof typeof texts;
  confirm: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  // Okno gaśnie jeszcze przez chwilę po zamknięciu, więc liczba w tekście musi zostać.
  const [shown, setShown] = useState(full ?? 0);
  if (full !== null && full !== shown) setShown(full);
  const { title, oldest, after } = texts[what];

  return (
    <ConfirmDialog
      open={full !== null}
      onClose={onClose}
      onConfirm={onConfirm}
      title={title}
      description={`Wersja pokazowa zapisuje je w Twojej przeglądarce, a ta ma limit. Usuń ${oldest(shown)}, ${after}`}
      keep="Zostaw"
      confirm={confirm}
    />
  );
}
