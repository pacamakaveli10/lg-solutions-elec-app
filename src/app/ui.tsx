"use client";

// Composants partagés du design system (badges, cartes KPI, en-têtes,
// boutons, champs). Client : le bouton Imprimer utilise window.print().
import Link from "next/link";
import type { ReactNode } from "react";
import {
  LIBELLES_STATUT_DEVIS,
  LIBELLES_STATUT_FACTURE,
  LIBELLES_STATUT_PROJET,
} from "@/lib/statuts";

/* ------------------------------------------------------------------ */
/* Badges de statut                                                    */
/* ------------------------------------------------------------------ */

const TON_DEVIS: Record<string, string> = {
  BROUILLON: "badge-gris",
  ENVOYE: "badge-bleu",
  ACCEPTE: "badge-vert",
  A_FACTURER: "badge-ambre",
  FACTURE: "badge-vert",
  REFUSE: "badge-rouge",
  EXPIRE: "badge-gris",
};

const TON_FACTURE: Record<string, string> = {
  BROUILLON: "badge-gris",
  ENVOYEE: "badge-bleu",
  PAYEE: "badge-vert",
  PARTIELLEMENT_PAYEE: "badge-ambre",
  "EN RETARD": "badge-rouge",
  ANNULEE: "badge-rouge",
};

const TON_PROJET: Record<string, string> = {
  EN_PREPARATION: "badge-gris",
  EN_COURS: "badge-bleu",
  TERMINE: "badge-vert",
  ANNULE: "badge-rouge",
};

const LIBELLES: Record<string, Record<string, string>> = {
  devis: LIBELLES_STATUT_DEVIS,
  facture: LIBELLES_STATUT_FACTURE,
  projet: LIBELLES_STATUT_PROJET,
};

const TONS: Record<string, Record<string, string>> = {
  devis: TON_DEVIS,
  facture: TON_FACTURE,
  projet: TON_PROJET,
};

export function Badge({
  statut,
  type,
}: {
  statut: string;
  type: "devis" | "facture" | "projet";
}) {
  const libelle = LIBELLES[type][statut] ?? statut;
  const ton = TONS[type][statut] ?? "badge-gris";
  return <span className={`badge ${ton}`}>{libelle}</span>;
}

/* ------------------------------------------------------------------ */
/* Carte KPI (tableau de bord)                                         */
/* ------------------------------------------------------------------ */

export function KpiCard({
  href,
  titre,
  valeur,
  texte,
}: {
  href: string;
  titre: string;
  valeur: string;
  texte: string;
}) {
  return (
    <Link href={href} className="card card-hover block p-4">
      <p className="text-sm font-medium text-slate-500">{titre}</p>
      <p className="mt-1 text-3xl font-bold text-navy-700">{valeur}</p>
      <p className="mt-2 text-xs text-slate-500">{texte}</p>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* En-tête de page (titre + actions)                                   */
/* ------------------------------------------------------------------ */

export function PageHeader({
  titre,
  sousTitre,
  actions,
}: {
  titre: string;
  sousTitre?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-navy-700">{titre}</h1>
        {sousTitre && <p className="mt-1 text-sm text-slate-600">{sousTitre}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Carte                                                               */
/* ------------------------------------------------------------------ */

export function Carte({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <section className={`card ${className}`.trim()}>{children}</section>;
}

/* ------------------------------------------------------------------ */
/* Bouton (lien ou bouton)                                             */
/* ------------------------------------------------------------------ */

type VarianteBouton = "primary" | "accent" | "secondary" | "danger" | "ghost";

export function Bouton({
  variante = "primary",
  href,
  type,
  className = "",
  children,
  ...props
}: {
  variante?: VarianteBouton;
  href?: string;
  type?: "button" | "submit" | "reset";
  className?: string;
  children: ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = `btn btn-${variante} ${className}`.trim();
  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type ?? "button"} className={classes} {...props}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Champ de formulaire (étiquette + contrôle)                          */
/* ------------------------------------------------------------------ */

export function Champ({
  libelle,
  children,
  className = "",
}: {
  libelle: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`.trim()}>
      <span className="label">{libelle}</span>
      {children}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Bouton « Imprimer » (ouvre la boîte de dialogue d'impression)       */
/* ------------------------------------------------------------------ */

export function BoutonImprimer() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn btn-secondary print-hidden"
    >
      Imprimer
    </button>
  );
}
