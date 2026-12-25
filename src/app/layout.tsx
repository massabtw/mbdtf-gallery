import type { Metadata } from "next";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "My Beautiful Dark Twisted Fantasy — Kanye West (2010)",
  description:
    "Edição interativa de My Beautiful Dark Twisted Fantasy (Kanye West, 2010) — direção de arte editorial carmesim e 6 experiências audiovisuais em WebGL.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} ${inter.variable}`}>
      <body className="bg-[#8F0B14] text-[#F5F2EB] font-sans antialiased overflow-hidden selection:bg-[#090808] selection:text-[#F5F2EB]">
        {children}
      </body>
    </html>
  );
}
