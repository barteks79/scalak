import { Suspense } from "react";
import { ResetVisitor } from "@/components/reset-visitor";
import { readVisitor, savesToDatabase } from "@/lib/demo";

/** Informacja, że zmiany są tylko u gościa. Przy zapisie do bazy jej nie ma. */
export function VisitorNote() {
  if (savesToDatabase) return null;
  return (
    <div className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-muted p-4 max-sm:flex-col max-sm:items-start">
      <p>
        Wersja pokazowa. Twoje zamówienia i&nbsp;zmiany zapisują się tylko w&nbsp;tej przeglądarce, więc nikt inny ich nie
        widzi.
      </p>
      <Suspense fallback={<ResetVisitor disabled />}>
        <Reset />
      </Suspense>
    </div>
  );
}

async function Reset() {
  const { orders, statuses, offer } = await readVisitor();
  return <ResetVisitor disabled={!orders.length && !Object.keys(statuses).length && !Object.keys(offer).length} />;
}
