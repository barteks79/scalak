import { PanelNav } from "@/components/panel-nav";
import { VisitorNote } from "@/components/visitor-note";

/** Dostęp sprawdza każda strona z osobna przez `requireAdmin`. Tutaj nie ma żadnych danych. */
export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <div className="wrap py-8 lg:py-14">
      <h1 className="text-4xl lg:text-[3.25rem]">Panel admina</h1>
      <PanelNav />
      <VisitorNote />
      <div className="mt-8">{children}</div>
    </div>
  );
}
