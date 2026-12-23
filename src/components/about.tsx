import { PhoneIcon } from "lucide-react";
import { Rating } from "@/components/rating";
import { buttonVariants } from "@/components/ui/button";
import { shop } from "@/lib/shop";
import { cn } from "@/lib/utils";

const card = "rounded-3xl bg-muted p-6 lg:p-8";
const big = "text-[2.4rem] leading-none font-medium tracking-tight text-primary lg:text-[3.2rem]";

export function About() {
  return (
    <>
      <div data-reveal className="grid gap-x-16 gap-y-4 lg:grid-cols-2 lg:items-end">
        <h2 className="text-3xl lg:text-[2.6rem]">
          Składamy sprzęt
          <br />
          z&nbsp;powrotem w&nbsp;całość.
        </h2>
        <p className="max-w-[48ch] text-lg text-muted-foreground lg:justify-self-end">
          Scalak to potocznie układ scalony. Szukamy usterki miernikiem i&nbsp;pod mikroskopem, więc często wystarcza
          wymiana jednej części.
        </p>
      </div>

      <div className="mt-8 grid gap-3 lg:mt-12 lg:grid-cols-[1.7fr_1fr] lg:gap-4">
        <div
          data-reveal
          className="relative flex flex-col justify-center overflow-hidden rounded-3xl border p-6 lg:row-span-2 lg:p-10"
        >
          <Rating />
        </div>

        <div data-reveal className={card}>
          <p className={big}>1&nbsp;układ</p>
          <p className="mt-3 text-muted-foreground lg:text-lg">wymieniamy zamiast całej płyty, gdy to wystarczy</p>
        </div>

        <div data-reveal className={cn(card, "flex flex-col items-start justify-between gap-5")}>
          <p className="text-xl font-medium lg:text-2xl">Nie wiesz, co się zepsuło? Zadzwoń, podpowiemy.</p>
          <a href={shop.phoneHref} className={cn(buttonVariants({ size: "xl" }))}>
            <PhoneIcon aria-hidden />
            {shop.phone}
          </a>
        </div>
      </div>
    </>
  );
}
