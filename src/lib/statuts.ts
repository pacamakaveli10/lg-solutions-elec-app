// Libellés français des statuts (devis, factures, projets).
export const LIBELLES_STATUT_DEVIS: Record<string, string> = {
  BROUILLON: "Brouillon",
  ENVOYE: "Envoyé",
  ACCEPTE: "Accepté",
  A_FACTURER: "À facturer",
  FACTURE: "Facturé",
  REFUSE: "Refusé",
  EXPIRE: "Expiré",
};

export const LIBELLES_STATUT_FACTURE: Record<string, string> = {
  BROUILLON: "Brouillon",
  ENVOYEE: "Envoyée",
  PAYEE: "Payée",
  PARTIELLEMENT_PAYEE: "Partiellement payée",
  EN_RETARD: "En retard",
  ANNULEE: "Annulée",
};

export const LIBELLES_STATUT_PROJET: Record<string, string> = {
  EN_PREPARATION: "En préparation",
  EN_COURS: "En cours",
  TERMINE: "Terminé",
  ANNULE: "Annulé",
};

export const LIBELLES_MOYEN_RELANCE: Record<string, string> = {
  TELEPHONE: "Téléphone",
  EMAIL: "E-mail",
  COURRIER: "Courrier",
};
