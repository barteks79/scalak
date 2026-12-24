import { Suspense } from "react";
import { ResetVisitor } from "@/components/reset-visitor";
import { readVisitor, savesToDatabase } from "@/lib/demo";

/** Informacja, że zmiany są tylko u gościa. Przy zapisie do bazy jej nie ma. */
export function VisitorNote() {
  if (savesToDatabase) return null;
  return (
    <div className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-muted p-4 max-sm:flex-col max-sm:items-start">
      <p>
        Wersja pokazowa. Twoje zamówienia, wiadomości i&nbsp;zmiany zapisują się tylko w&nbsp;tej przeglądarce, więc nikt
        inny ich nie widzi.
      </p>
      <Suspense fallback={<ResetVisitor disabled />}>
        <Reset />
      </Suspense>
    </div>
  );
}

async function Reset() {
  const { orders, statuses, offer, messages } = await readVisitor();
  const changes = [orders, messages, Object.keys(statuses), Object.keys(offer)];
  return <ResetVisitor disabled={changes.every((list) => !list.length)} />;
}
