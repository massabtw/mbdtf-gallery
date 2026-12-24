import type { Metadata } from "next";
import { Cinzel, Cormorant_Garamond, Oswald } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["200", "300", "400", "500"],
  variable: "--font-oswald",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MBDTF — Exposição Barroca Audio-Reativa",
  description:
    "Galeria horizontal de museu barroco em cinco salas, prólogo interativo em E6 e coda circular com MPC, inspirada em My Beautiful Dark Twisted Fantasy (2010).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${cinzel.variable} ${cormorant.variable} ${oswald.variable}`}
    >
      <body className="bg-[#050404] text-[#F2ECE1] antialiased overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
