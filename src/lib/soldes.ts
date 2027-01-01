// Soldes des factures : montants dus, payés, avoirs et acomptes.
// Fonctions pures, utilisables côté serveur (actions, pages).
// Aucune donnée réelle ici.

import { arrondir2 } from "@/lib/lignes";

export type LigneMontant = { montant: unknown };

export type FactureSolde = {
  totalTtc: unknown;
  paiements: LigneMontant[];
  avoirs: LigneMontant[];
  acomptes: LigneMontant[];
};

function somme(montants: LigneMontant[]): number {
  return montants.reduce((somme, m) => somme + Number(m.montant), 0);
}

/** Total des paiements enregistrés sur une facture. */
export function totalPaye(facture: FactureSolde): number {
  return arrondir2(somme(facture.paiements));
}

/** Total des avoirs émis sur une facture. */
export function totalAvoirs(facture: FactureSolde): number {
  return arrondir2(somme(facture.avoirs));
}

/** Total des acomptes versés sur une facture. */
export function totalAcomptes(facture: FactureSolde): number {
  return arrondir2(somme(facture.acomptes));
}

/** Reste à payer d'une facture : TTC − paiements − avoirs − acomptes. */
export function resteAPayerFacture(facture: FactureSolde): number {
  return Math.max(
    0,
    arrondir2(
      Number(facture.totalTtc) -
        totalPaye(facture) -
        totalAvoirs(facture) -
        totalAcomptes(facture),
    ),
  );
}
