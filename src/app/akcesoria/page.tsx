import type { Metadata } from "next";
import { Suspense } from "react";
import { Catalog, CatalogView } from "@/components/catalog";

export const metadata: Metadata = {
  title: "Akcesoria do iPhone, iPad i MacBook",
  description: "Przewody, ładowarki, pokrowce i słuchawki dobrane do modelu urządzenia.",
};

export default function AccessoriesPage() {
  return (
    <div className="wrap py-8 lg:py-14">
      <h1 className="text-4xl lg:text-[3.25rem]">Akcesoria</h1>
      <p className="mt-4 mb-8 max-w-[52ch] text-lg text-muted-foreground">
        Wybierz model, a&nbsp;pokażemy tylko to, co do niego pasuje. To wersja pokazowa: produkty, ceny
        i&nbsp;dostępność są przykładowe.
      </p>
      <Suspense fallback={<CatalogView model={null} typ={null} sort={null} dostepne={null} />}>
        <Catalog />
      </Suspense>
    </div>
  );
}
