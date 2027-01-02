import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Coquille from "./coquille";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "LG Solutions Elec — Gestion",
  description:
    "Application de gestion LG Solutions Elec : clients, devis, factures, projets.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <Coquille>{children}</Coquille>
      </body>
    </html>
  );
}
