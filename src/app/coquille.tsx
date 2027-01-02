"use client";

// Coquille de l'application : barre latérale bleu marine sur desktop,
// barre supérieure + navigation horizontale défilante sur mobile.
// Sur la page de connexion PIN, seule la carte centrée s'affiche.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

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

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sun-500 text-xl font-bold text-navy-700"
      >
        ☀
      </span>
      <span className="leading-tight">
        <span className="block text-base font-bold text-white">
          LG Solutions Elec
        </span>
        <span className="block text-xs text-navy-200">
          Gestion — devis, factures, clients
        </span>
      </span>
    </Link>
  );
}

export default function Coquille({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const estConnexion = pathname === "/connexion";

  if (estConnexion) {
    return (
      <div className="flex min-h-screen flex-col">
        <main className="mx-auto w-full max-w-md flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="py-4 text-center text-xs text-slate-500">
          LG Solutions Elec — Waterloo
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      {/* Barre latérale (desktop) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-navy-700 p-4 text-white md:flex print-hidden">
        <Logo />
        <nav className="mt-8 flex flex-col gap-1" aria-label="Navigation principale">
          {navigation.map((item) => {
            const actif =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={actif ? "page" : undefined}
                className={`nav-link ${actif ? "nav-link-active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <p className="mt-auto pt-4 text-xs text-navy-300">
          LG Solutions Elec — Waterloo
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barre supérieure (mobile) */}
        <header className="bg-navy-700 px-4 pb-0 pt-3 text-white md:hidden print-hidden">
          <Logo />
          <nav
            className="mt-3 flex gap-1 overflow-x-auto pb-3"
            aria-label="Navigation principale"
          >
            {navigation.map((item) => {
              const actif =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={actif ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${
                    actif
                      ? "border-b-2 border-sun-500 bg-navy-600 text-white"
                      : "text-navy-100 hover:bg-navy-600 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 print-hidden">
          LG Solutions Elec — Waterloo — Application de gestion
        </footer>
      </div>
    </div>
  );
}
