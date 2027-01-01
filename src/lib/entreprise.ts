import { prisma } from "@/lib/prisma";

// Coordonnées de l'entreprise (LG Solutions Elec), stockées en base
// dans la table Setting et renseignées par Loange dans Paramètres.
// Jamais codées en dur : elles alimentent l'export UBL (Peppol) et
// rien d'autre pour l'instant. Aucune donnée de démonstration.

export const CLES_ENTREPRISE = [
  "entreprise_nom",
  "entreprise_tva",
  "entreprise_bce",
  "entreprise_iban",
  "entreprise_adresse",
  "entreprise_code_postal",
  "entreprise_ville",
  "entreprise_pays",
  "entreprise_telephone",
  "entreprise_email",
] as const;

export type CoordonneesEntreprise = Record<string, string>;

/** Coordonnées d'entreprise enregistrées (chaînes vides si absentes). */
export async function getCoordonneesEntreprise(): Promise<CoordonneesEntreprise> {
  const coords: CoordonneesEntreprise = {};
  for (const cle of CLES_ENTREPRISE) coords[cle] = "";
  try {
    const reglages = await prisma.setting.findMany({
      where: { cle: { in: [...CLES_ENTREPRISE] } },
    });
    for (const reglage of reglages) coords[reglage.cle] = reglage.valeur;
  } catch {
    // Base indisponible : coordonnées vides (l'export sera bloqué).
  }
  return coords;
}
