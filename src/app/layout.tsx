import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "LG Solutions Elec — Gestion",
  description:
    "Application de gestion LG Solutions Elec : clients, devis, factures, projets.",
};

const navigation = [
  { href: "/", label: "Tableau de bord" },
  { href: "/clients", label: "Clients" },
  { href: "/projets", label: "Projets" },
  { href: "/devis", label: "Devis" },
  { href: "/factures", label: "Factures" },
  { href: "/relances", label: "Relances" },
  { href: "/catalogue", label: "Catalogue" },
  { href: "/parametres", label: "Paramètres" },
];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        <header className="bg-marine-700 text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-soleil text-xl font-bold text-marine-700"
              >
                ☀
              </span>
              <span className="leading-tight">
                <span className="block text-base font-bold">
                  LG Solutions Elec
                </span>
                <span className="block text-xs text-marine-200">
                  Gestion — devis, factures, clients
                </span>
              </span>
            </Link>
            <nav className="flex gap-1 text-sm">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded px-3 py-2 hover:bg-marine-600"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
          LG Solutions Elec — Waterloo — Application de gestion (phase 1b :
          base branchée, clients / devis / factures)
        </footer>
      </body>
    </html>
  );
}
