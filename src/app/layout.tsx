import type { Metadata } from "next";
import { Bodoni_Moda, Inter } from "next/font/google";
import "./globals.css";

const bodoniModa = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "My Beautiful Dark Twisted Fantasy — Visual Album Cinema",
  description:
    "Álbum visual cinematográfico em tela cheia inspirado em My Beautiful Dark Twisted Fantasy (Kanye West, 2010), com sample real de E6 e montagem sincronizada.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${bodoniModa.variable} ${inter.variable}`}
    >
      <body className="bg-[#050404] text-[#F4EFE6] font-sans antialiased overflow-hidden select-none selection:bg-[#8F0B10] selection:text-[#F4EFE6]">
        {children}
      </body>
    </html>
  );
}
