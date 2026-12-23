import Image from "next/image";
import Link from "next/link";
import { categories, PROMO } from "@/lib/products";
import { devices, shop } from "@/lib/shop";

const columns = [
  {
    title: "Naprawy",
    links: devices.map((d) => ({ label: d.name, href: `/#${d.id}` })),
  },
  {
    title: "Akcesoria",
    links: [
      ...categories.map((c) => ({ label: c.name, href: `/akcesoria?typ=${c.id}` })),
      { label: "Promocje", href: `/akcesoria?typ=${PROMO}` },
    ],
  },
  {
    title: "Serwis",
    links: [
      { label: "O nas", href: "/#onas" },
      { label: "Jak to działa", href: "/#jak-to-dziala" },
      { label: "Panel admina", href: "/panel" },
    ],
  },
  {
    title: "Kontakt",
    links: [
      { label: shop.phone, href: shop.phoneHref },
      { label: shop.email, href: `mailto:${shop.email}` },
    ],
  },
];

function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-block py-1.5 underline-offset-4 hover:underline">
      {label}
    </Link>
  );
}

const heading = "mb-2.5 border-b border-white/35 pb-2.5 text-lg font-semibold";

/** Wycięcie na znak. ::before i ::after zaokrąglają rogi karty, które z nim sąsiadują. */
const notch =
  "absolute -top-px -left-px rounded-br-(--r) bg-background pt-px pr-6 pb-6 pl-px lg:pr-10 lg:pb-10 " +
  "before:absolute before:top-0 before:left-full before:size-(--r) before:bg-(image:--corner) " +
  "after:absolute after:top-full after:left-0 after:size-(--r) after:bg-(image:--corner) " +
  "[--corner:radial-gradient(circle_at_100%_100%,transparent_calc(var(--r)-0.5px),var(--background)_var(--r))]";

export function Footer() {
  return (
    <footer id="kontakt" className="wrap scroll-mt-20 pt-18 pb-6 lg:pt-28 lg:pb-10">
      <div
        data-reveal
        className="relative rounded-(--r) bg-primary px-5 pt-36 pb-7 text-white [--r:1.65rem] lg:px-12 lg:pt-12 lg:pb-9"
      >
        <Link href="/" aria-label="Scalak, strona główna" className={notch}>
          <Image src="/logo.svg" alt="" width={48} height={48} className="size-22 lg:size-32" />
        </Link>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 text-[0.9375rem] sm:grid-cols-3 lg:flex lg:min-h-48 lg:pl-42 xl:gap-x-8">
          {columns.map(({ title, links }) => (
            // Na telefonie kontakt dostaje cały wiersz na końcu, bo e-mail nie mieści się w połowie.
            <div key={title} className="lg:grow max-sm:nth-4:order-last max-sm:nth-4:col-span-2">
              <h2 className={heading}>{title}</h2>
              <ul>
                {links.map((l) => (
                  <li key={l.label}>
                    <FooterLink {...l} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <address className="not-italic lg:grow">
            <h2 className={heading}>Adres</h2>
            <p className="py-1.5">{shop.street}</p>
            <p className="py-1.5">{shop.city}</p>
            <p className="py-1.5">{shop.hours}</p>
          </address>
        </div>

        <div className="mt-10 flex min-h-11 items-center justify-between gap-6 border-t border-white/35 pt-5 text-[0.9375rem] lg:mt-14">
          <p>{shop.name} 2026. Projekt koncepcyjny.</p>
          <a
            href={shop.github}
            target="_blank"
            rel="noreferrer"
            aria-label="Kod strony na GitHubie"
            className="grid size-11 shrink-0 place-items-center transition-opacity hover:opacity-75 max-lg:absolute max-lg:top-4 max-lg:right-3 lg:-mr-3"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-6 fill-current lg:size-5">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
          </a>
        </div>
        <p className="mt-3 text-xs leading-relaxed lg:mt-2">
          Scalak to fikcyjna marka, niepowiązana z&nbsp;Apple Inc. Zdjęcia produktów pochodzą ze sklepu Apple. Apple,
          iPhone, iPad, iMac, MacBook i&nbsp;AirPods to znaki towarowe Apple Inc.
        </p>
      </div>
    </footer>
  );
}
