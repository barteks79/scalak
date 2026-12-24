import Image from "next/image";
import { ContactForm } from "@/components/contact-form";
import { cn } from "@/lib/utils";

function Shelves({ className }: { className: string }) {
  return (
    <Image
      src="/wneka.webp"
      alt=""
      fill
      sizes="(min-width: 75rem) 656px, (min-width: 64rem) 60vw, 100vw"
      className={cn("object-cover object-right", className)}
    />
  );
}

export function Contact() {
  return (
    <div data-reveal className="isolate grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="lg:py-6">
        <h2 className="text-3xl lg:text-[2.6rem]">Napisz do nas</h2>
        <p className="mt-3 mb-8 max-w-[46ch] text-lg text-muted-foreground lg:mb-10">
          Opisz usterkę albo zapytaj o&nbsp;akcesoria. Im więcej szczegółów, tym łatwiej nam pomóc.
        </p>
        <ContactForm />
      </div>
      {/* Na komputerze zdjęcie zaczyna się już pod formularzem i z lewej przechodzi z tła przez rozmycie w ostry obraz.
          Dwie warstwy, bo backdrop-filter pod maską nie działa w Safari. */}
      <div className="relative -z-10 h-[26rem] overflow-hidden rounded-3xl lg:-ml-28 lg:h-[43rem] lg:rounded-l-none lg:mask-[linear-gradient(to_right,transparent,#0002_3.5rem,#000a_8.5rem,#000_14rem)]">
        <Shelves className="blur-lg max-lg:hidden" />
        <Shelves className="lg:mask-[linear-gradient(to_right,transparent_5rem,#000_12.5rem)] xl:mask-[linear-gradient(to_right,transparent_7rem,#000_17rem)]" />
      </div>
    </div>
  );
}
