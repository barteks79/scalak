import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { CartProvider } from "@/components/cart";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { ViewProvider } from "@/components/view-switch";
import { savesToDatabase } from "@/lib/demo";
import { getOffer } from "@/lib/offer";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "Scalak | Serwis i akcesoria Apple", template: "%s | Scalak" },
  description:
    "Naprawy iPhone, MacBook, iPad i iMac oraz akcesoria dobrane do modelu. Projekt koncepcyjny.",
  // Marka jest fikcyjna, więc strona ma się nie pojawiać w wyszukiwarkach.
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" data-scroll-behavior="smooth" className={`${onest.variable} antialiased`}>
      <body className="flex min-h-svh flex-col">
        <a
          href="#tresc"
          className="sr-only z-50 bg-card p-3 focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
        >
          Przejdź do treści
        </a>
        <CartProvider offer={await getOffer()} visitorChanges={!savesToDatabase}>
          <ViewProvider>
            <Header />
            <main id="tresc" className="flex-1">
              {children}
            </main>
            <Footer />
          </ViewProvider>
        </CartProvider>
      </body>
    </html>
  );
}
