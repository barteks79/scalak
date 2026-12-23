"use client";

import { useTransition } from "react";
import { resetVisitor } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function ResetVisitor({ disabled }: { disabled: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      className="h-10 px-4 text-base"
      disabled={disabled || pending}
      onClick={() => startTransition(resetVisitor)}
    >
      Przywróć dane początkowe
    </Button>
  );
}
