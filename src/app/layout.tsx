import type { Metadata, Viewport } from "next";
import { Figtree, Inter, Manrope, Onest } from "next/font/google";
import "./globals.css";

// Fontes carregadas com o próprio sistema (funcionam sem internet). Onest + Figtree são as da comunicação digital da UORT.
const onest = Onest({ variable: "--f-onest", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const figtree = Figtree({ variable: "--f-figtree", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const manrope = Manrope({ variable: "--f-manrope", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const inter = Inter({ variable: "--f-inter", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "UORT TV", template: "%s · UORT TV" },
  description: "Plataforma de comunicação digital da UORT Ortopedia e Traumatologia.",
  robots: { index: false, follow: false },
  icons: { icon: "/brand/favicon.svg" },
};

export const viewport: Viewport = { themeColor: "#0B252C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${onest.variable} ${figtree.variable} ${manrope.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
