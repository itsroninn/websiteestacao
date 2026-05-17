import type { Metadata } from "next";
import { Space_Grotesk, Archivo_Black } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-space" });
const archivoBlack = Archivo_Black({ subsets: ["latin"], weight: ["400"], display: "swap", variable: "--font-archivo" });

export const metadata: Metadata = {
  title: "Atacarejo Roupas",
  description: "Roupas no atacado. Peças avulsas ou grades fechadas.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${spaceGrotesk.variable} ${archivoBlack.variable}`} suppressHydrationWarning>
      <body>
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}
