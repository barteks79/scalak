"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  createContext,
  startTransition,
  use,
  useEffect,
  useOptimistic,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Loading } from "@/components/loading";

const View = createContext<{ target: string | null; go: (href: string, scroll?: boolean) => boolean }>({
  target: null,
  go: () => false,
});

/**
 * Filtr, wyszukiwarka i numer strony zmieniają tylko parametry adresu, a wtedy React trzyma stary widok aż do przyjścia
 * danych. Tutaj wybór widać od razu: `target` to adres, na który czekamy.
 */
export function ViewProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [target, setTarget] = useOptimistic<string | null>(null);

  /** Zwraca false, gdy to zwykłe przejście na inną stronę. Ona ma własny szkielet. */
  function go(href: string, scroll = true) {
    const url = new URL(href, location.href);
    if (url.pathname !== location.pathname || (!target && url.search === location.search)) return false;
    // Next przewinąłby na górę dopiero razem z danymi.
    if (scroll) scrollTo({ top: 0, behavior: "instant" });
    startTransition(() => {
      setTarget(href);
      router.push(href, { scroll: false });
    });
    return true;
  }

  return <View value={{ target, go }}>{children}</View>;
}

/** Adres, na który strona właśnie czeka, albo null. */
export const useTarget = () => use(View).target;

/** Link, który może prowadzić na tę samą stronę z innymi parametrami. */
export function ViewLink({ href, scroll, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const { go } = use(View);
  return <Link {...props} href={href} scroll={scroll} onNavigate={(event) => go(href, scroll) && event.preventDefault()} />;
}

/** Formularz, którego pola trafiają do adresu tej samej strony. */
export function ViewForm({ action, ...props }: Omit<ComponentProps<"form">, "action" | "ref"> & { action: string }) {
  const { go } = use(View);
  return (
    <Form
      {...props}
      action={action}
      onSubmit={(event) => {
        const fields = [...new FormData(event.currentTarget)].map(([name, value]) => [name, String(value)]);
        if (go(`${action}?${new URLSearchParams(fields)}`)) event.preventDefault();
      }}
    />
  );
}

/** Część strony zależna od parametrów adresu. Ukryta zachowuje swój stan, np. schowaną linię wykresu. */
export function Results({ skeleton, children }: { skeleton: ReactNode; children: ReactNode }) {
  const waiting = useTarget() !== null;
  const [late, setLate] = useState(false);

  // Zapamiętany widok jest gotowy po 2-3 klatkach, więc szkielet tylko by mignął.
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(setLate, 80, true);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [waiting]);

  const empty = waiting && late;
  return (
    <>
      {empty && <Loading>{skeleton}</Loading>}
      <Activity mode={empty ? "hidden" : "visible"}>{children}</Activity>
    </>
  );
}
