// Lignes détaillées des devis et factures (façon Costructor).
// Fonctions pures, utilisables côté serveur (actions) et côté client
// (éditeur de lignes, totaux en direct). Aucune donnée réelle ici.

export type TypeLigne =
  | "FOURNITURE"
  | "MAIN_OEUVRE"
  | "SOUS_TRAITANCE"
  | "TEXTE"
  | "SECTION";

export const TYPES_LIGNE: { valeur: TypeLigne; libelle: string }[] = [
  { valeur: "FOURNITURE", libelle: "Fourniture" },
  { valeur: "MAIN_OEUVRE", libelle: "Main-d'œuvre" },
  { valeur: "SOUS_TRAITANCE", libelle: "Sous-traitance" },
  { valeur: "TEXTE", libelle: "Texte" },
  { valeur: "SECTION", libelle: "Section" },
];

export const LIBELLES_TYPE_LIGNE: Record<TypeLigne, string> = {
  FOURNITURE: "Fourniture",
  MAIN_OEUVRE: "Main-d'œuvre",
  SOUS_TRAITANCE: "Sous-traitance",
  TEXTE: "Texte",
  SECTION: "Section",
};

/** Une ligne de type TEXTE ou SECTION n'a ni prix ni quantité. */
export function ligneSansPrixEtQuantite(type: TypeLigne): boolean {
  return type === "TEXTE" || type === "SECTION";
}

export type LigneSaisie = {
  type: TypeLigne;
  designation: string;
  description?: string | null;
  quantite?: number | null;
  unite?: string | null;
  prixAchatHt?: number | null;
  marge?: number | null;
  prixVenteHt?: number | null;
  remise?: number | null;
  tauxTva: number;
  produitId?: number | null;
};

export function arrondir2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Prix de vente HT d'une ligne : si un prix d'achat est renseigné, il est
 * calculé depuis la marge (prix d'achat × (1 + marge %)) ; sinon c'est le
 * prix de vente saisi directement.
 */
export function prixVenteLigne(ligne: LigneSaisie): number {
  if (ligneSansPrixEtQuantite(ligne.type)) return 0;
  if (
    ligne.prixAchatHt !== null &&
    ligne.prixAchatHt !== undefined &&
    ligne.prixAchatHt > 0
  ) {
    return arrondir2(
      ligne.prixAchatHt * (1 + (ligne.marge ?? 0) / 100),
    );
  }
  return arrondir2(ligne.prixVenteHt ?? 0);
}

/** Total HT d'une ligne : quantité × prix de vente × (1 − remise %). */
export function totalLigne(ligne: LigneSaisie): number {
  if (ligneSansPrixEtQuantite(ligne.type)) return 0;
  const quantite = ligne.quantite ?? 0;
  const remise = Math.min(100, Math.max(0, ligne.remise ?? 0));
  return arrondir2(quantite * prixVenteLigne(ligne) * (1 - remise / 100));
}

export type TotauxLignes = {
  totalHt: number;
  totalTva: number;
  totalTtc: number;
  /** HT par taux de TVA, ex. { 6: 120, 21: 450 }. */
  htParTaux: Record<number, number>;
  /** TVA par taux, ex. { 6: 7.2, 21: 94.5 }. */
  tvaParTaux: Record<number, number>;
};

/** Totaux calculés automatiquement à partir des lignes. */
export function calculerTotaux(lignes: LigneSaisie[]): TotauxLignes {
  const htParTaux: Record<number, number> = {};
  const tvaParTaux: Record<number, number> = {};
  let totalHt = 0;
  let totalTva = 0;
  for (const ligne of lignes) {
    const ht = totalLigne(ligne);
    totalHt = arrondir2(totalHt + ht);
    const taux = ligne.tauxTva === 6 ? 6 : 21;
    const tva = arrondir2((ht * taux) / 100);
    htParTaux[taux] = arrondir2((htParTaux[taux] ?? 0) + ht);
    tvaParTaux[taux] = arrondir2((tvaParTaux[taux] ?? 0) + tva);
    totalTva = arrondir2(totalTva + tva);
  }
  return {
    totalHt,
    totalTva,
    totalTtc: arrondir2(totalHt + totalTva),
    htParTaux,
    tvaParTaux,
  };
}

/** Net à payer : TTC moins l'acompte éventuel (jamais négatif). */
export function netAPayer(totalTtc: number, acompte: number | null | undefined): number {
  return Math.max(0, arrondir2(totalTtc - (acompte ?? 0)));
}

// ---------------- Rentabilité (détail du devis) ----------------

export type RentabiliteCategorie = {
  debourse: number;
  totalHt: number;
  marge: number;
};

export type Rentabilite = {
  debourseTotal: number;
  totalHt: number;
  marge: number;
  margeNette: number;
  parCategorie: Record<"FOURNITURE" | "MAIN_OEUVRE" | "SOUS_TRAITANCE", RentabiliteCategorie>;
};

/**
 * Rentabilité calculée depuis les lignes, sans nouveau modèle.
 * Déboursé = prix d'achat × quantité ; marge = total HT − déboursé.
 * Les lignes sans prix d'achat (ex. main-d'œuvre facturée sans achat)
 * comptent un déboursé de 0. La marge nette est ici égale à la marge
 * (pas de frais généraux saisis dans l'application pour l'instant).
 */
export function calculerRentabilite(lignes: LigneSaisie[]): Rentabilite {
  const parCategorie: Rentabilite["parCategorie"] = {
    FOURNITURE: { debourse: 0, totalHt: 0, marge: 0 },
    MAIN_OEUVRE: { debourse: 0, totalHt: 0, marge: 0 },
    SOUS_TRAITANCE: { debourse: 0, totalHt: 0, marge: 0 },
  };
  let debourseTotal = 0;
  let totalHt = 0;
  for (const ligne of lignes) {
    if (ligneSansPrixEtQuantite(ligne.type)) continue;
    const ht = totalLigne(ligne);
    const debourse = arrondir2(
      (ligne.prixAchatHt ?? 0) * (ligne.quantite ?? 0),
    );
    totalHt = arrondir2(totalHt + ht);
    debourseTotal = arrondir2(debourseTotal + debourse);
    if (ligne.type in parCategorie) {
      const cat = parCategorie[ligne.type as keyof typeof parCategorie];
      cat.debourse = arrondir2(cat.debourse + debourse);
      cat.totalHt = arrondir2(cat.totalHt + ht);
    }
  }
  for (const cat of Object.values(parCategorie)) {
    cat.marge = arrondir2(cat.totalHt - cat.debourse);
  }
  const marge = arrondir2(totalHt - debourseTotal);
  return {
    debourseTotal,
    totalHt,
    marge,
    margeNette: marge,
    parCategorie,
  };
}
