import { ArrowRightIcon, WrenchIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { About } from "@/components/about";
import { Contact } from "@/components/contact";
import { RepairHero } from "@/components/repair-hero";
import { Repairs } from "@/components/repairs";
import { Reveal } from "@/components/reveal";
import { Shatter } from "@/components/shatter";
import { Steps } from "@/components/steps";
import { buttonVariants } from "@/components/ui/button";
import { categories, photo } from "@/lib/products";
import { pl, warranty } from "@/lib/shop";
import { cn } from "@/lib/utils";

const facts = [
  { title: "0 zł", text: "Diagnoza i kurier" },
  { title: warranty, text: "Gwarancji na naprawę" },
  { title: "10–18", text: "Pon.–pt." },
];

const section = "wrap scroll-mt-14 pt-18 md:scroll-mt-6 lg:scroll-mt-2 lg:pt-28";
const lead = "mt-3 max-w-[56ch] text-lg text-muted-foreground";

function Facts({ className }: { className?: string }) {
  return (
    <ul className={cn("grid grid-cols-3 gap-4 lg:max-w-[34rem] lg:gap-7", className)}>
      {facts.map(({ title, text }) => (
        <li key={title} className="border-t pt-4">
          <p className="text-xl tracking-tight sm:text-[1.75rem] sm:leading-tight">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{pl(text)}</p>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <>
      <Reveal />
      <RepairHero>
        <div className="relative z-10 pt-4 lg:pt-0">
          <h1 className="text-[min(9vw,3.4rem)] leading-[1.06] lg:text-[clamp(2.75rem,min(5vw,8.6svh),4rem)]">
            <span className="sr-only">Twój iPhone jest rozbity? Naprawimy go.</span>
            <span aria-hidden>
              Twój iPhone
              <Shatter from="jest rozbity." to="znowu działa." />
              <span className="text-[#73879a]">
                <Shatter from="Naprawimy go." to="Możesz go odebrać." delay={0.05} />
              </span>
            </span>
          </h1>
          <p className="mt-3 max-w-[46ch] text-muted-foreground sm:text-lg lg:mt-7">
            <strong className="font-medium text-foreground">Serwis i&nbsp;akcesoria Apple w&nbsp;Warszawie.</strong>{" "}
            <span className="max-sm:hidden">
              Naprawiamy iPhone’y, MacBooki, iPady i&nbsp;iMaki. Diagnoza jest bezpłatna i&nbsp;do niczego nie
              zobowiązuje.
            </span>
          </p>
          <div className="mt-4 flex flex-wrap gap-2 sm:gap-3 lg:mt-8">
            <a href="#naprawy" className={cn(buttonVariants({ size: "xl" }))}>
              Wybierz usterkę
              <ArrowRightIcon aria-hidden />
            </a>
            <Link href="/akcesoria" className={cn(buttonVariants({ variant: "ghost", size: "xl" }), "glass")}>
              Akcesoria
            </Link>
          </div>
          <Facts className="mt-[min(3.5rem,6svh)] max-lg:hidden" />
        </div>
      </RepairHero>

      <div className="wrap lg:hidden">
        <Facts className="text-center" />
      </div>

      <section id="naprawy" className={section}>
        <div className="text-center">
          <span data-reveal aria-hidden className="mx-auto mb-5 grid size-11 place-items-center rounded-full border bg-muted">
            <WrenchIcon strokeWidth={1.6} className="size-5 text-primary" />
          </span>
          <h2 data-reveal className="text-3xl lg:text-[2.6rem]">Co naprawiamy</h2>
          <p data-reveal className={cn(lead, "mx-auto text-balance")}>
            Wybierz urządzenie i&nbsp;sprawdź, w&nbsp;czym możemy pomóc.
          </p>
        </div>
        <Repairs />
      </section>

      <section id="onas" className={section}>
        <About />
      </section>

      <section id="jak-to-dziala" className={section}>
        <Steps />
      </section>

      <section id="akcesoria" className={section}>
        <div data-reveal className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h2 className="text-3xl lg:text-[2.6rem]">Akcesoria</h2>
            <p className={lead}>Wybierz model urządzenia, a&nbsp;pokażemy tylko to, co do niego pasuje.</p>
          </div>
          <Link href="/akcesoria" className={cn(buttonVariants({ variant: "outline", size: "xl" }))}>
            Wszystkie akcesoria
          </Link>
        </div>
        <ul className="mt-7 grid grid-cols-2 gap-3 lg:mt-10 lg:grid-cols-4 lg:gap-5">
          {categories.map((c) => (
            <li key={c.id} data-reveal>
              <Link
                href={`/akcesoria?typ=${c.id}`}
                className="group block rounded-2xl bg-tile text-lg font-medium transition-colors duration-300 hover:bg-[#eaebed] lg:text-xl"
              >
                <Image
                  src={photo({ id: c.cover })}
                  alt=""
                  width={800}
                  height={800}
                  sizes="(min-width: 64rem) 270px, 50vw"
                  className="w-full"
                />
                <span className="block px-4 pb-4 transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-[1.5px] lg:px-6 lg:pb-6">
                  {c.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="kontakt" className={section}>
        <Contact />
      </section>
    </>
  );
}
