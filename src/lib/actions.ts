"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculerReferenceStructuree } from "@/lib/reference-structuree";
import { resteAPayerFacture } from "@/lib/soldes";
import {
  calculerTotaux,
  prixVenteLigne,
  totalLigne,
  ligneSansPrixEtQuantite,
  arrondir2,
  type LigneSaisie,
  type TypeLigne,
} from "@/lib/lignes";

export type EtatFormulaire = { erreur?: string };

function texte(formData: FormData, cle: string): string {
  const valeur = formData.get(cle);
  return typeof valeur === "string" ? valeur.trim() : "";
}

function nombre(formData: FormData, cle: string): number | null {
  const brut = texte(formData, cle).replace(",", ".");
  if (!brut) return null;
  const n = Number(brut);
  return Number.isFinite(n) ? n : null;
}

function dateDuJour(plusJours = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + plusJours);
  return d;
}

function dateFormulaire(formData: FormData, cle: string): Date | null {
  const brut = texte(formData, cle);
  if (!brut) return null;
  const d = new Date(`${brut}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function decimal2(n: number): Prisma.Decimal {
  return new Prisma.Decimal(n.toFixed(2));
}

function numeroAnnuel(prefixe: string, id: number): string {
  const annee = new Date().getFullYear();
  return `${prefixe}-${annee}-${String(id).padStart(4, "0")}`;
}

const TYPES_LIGNE = [
  "FOURNITURE",
  "MAIN_OEUVRE",
  "SOUS_TRAITANCE",
  "TEXTE",
  "SECTION",
] as const;

/** Lignes envoyées par l'éditeur (champ caché JSON « lignes »). */
function lignesDuFormulaire(formData: FormData): LigneSaisie[] | null {
  const brut = texte(formData, "lignes");
  if (!brut) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(brut);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  const lignes: LigneSaisie[] = [];
  for (const entree of parsed) {
    if (typeof entree !== "object" || entree === null) return null;
    const e = entree as Record<string, unknown>;
    const type = typeof e.type === "string" ? e.type : "";
    if (!(TYPES_LIGNE as readonly string[]).includes(type)) return null;
    const tauxTva = Number(e.tauxTva);
    lignes.push({
      type: type as TypeLigne,
      designation: typeof e.designation === "string" ? e.designation.trim() : "",
      description:
        typeof e.description === "string" && e.description.trim()
          ? e.description.trim()
          : null,
      quantite: nombreOuNull(e.quantite),
      unite:
        typeof e.unite === "string" && e.unite.trim()
          ? e.unite.trim()
          : null,
      prixAchatHt: nombreOuNull(e.prixAchatHt),
      marge: nombreOuNull(e.marge),
      prixVenteHt: nombreOuNull(e.prixVenteHt),
      remise: nombreOuNull(e.remise) ?? 0,
      tauxTva: tauxTva === 6 ? 6 : 21,
      produitId:
        typeof e.produitId === "number" && Number.isInteger(e.produitId)
          ? e.produitId
          : null,
    });
  }
  return lignes;
}

function nombreOuNull(valeur: unknown): number | null {
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "") {
    const n = Number(valeur.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Erreur de validation des lignes, ou null si elles sont valides. */
function validerLignes(lignes: LigneSaisie[]): string | null {
  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i];
    const rang = i + 1;
    if (!ligne.designation) {
      return `Ligne ${rang} : la désignation est obligatoire.`;
    }
    if (ligneSansPrixEtQuantite(ligne.type)) continue;
    if (!ligne.quantite || ligne.quantite <= 0) {
      return `Ligne ${rang} : la quantité doit être supérieure à 0.`;
    }
    if (prixVenteLigne(ligne) <= 0) {
      return `Ligne ${rang} : indiquez un prix d'achat ou un prix de vente HT.`;
    }
    if ((ligne.remise ?? 0) < 0 || (ligne.remise ?? 0) > 100) {
      return `Ligne ${rang} : la remise doit être entre 0 et 100 %.`;
    }
  }
  return null;
}

function donneesLigne(
  ligne: LigneSaisie,
  ordre: number,
): {
  type: TypeLigne;
  designation: string;
  description: string | null;
  quantite: Prisma.Decimal | null;
  unite: string | null;
  prixAchatHt: Prisma.Decimal | null;
  marge: Prisma.Decimal | null;
  prixVenteHt: Prisma.Decimal | null;
  remise: Prisma.Decimal;
  tauxTva: number;
  totalHt: Prisma.Decimal;
  ordre: number;
  produitId: number | null;
} {
  const sansPrix = ligneSansPrixEtQuantite(ligne.type);
  return {
    type: ligne.type,
    designation: ligne.designation,
    description: ligne.description ?? null,
    quantite: sansPrix ? null : decimal2(ligne.quantite ?? 0),
    unite: sansPrix ? null : (ligne.unite ?? null),
    prixAchatHt:
      sansPrix || ligne.prixAchatHt === null || ligne.prixAchatHt === undefined
        ? null
        : decimal2(ligne.prixAchatHt),
    marge:
      sansPrix || ligne.marge === null || ligne.marge === undefined
        ? null
        : decimal2(ligne.marge),
    prixVenteHt: sansPrix ? null : decimal2(prixVenteLigne(ligne)),
    remise: decimal2(ligne.remise ?? 0),
    tauxTva: ligne.tauxTva,
    totalHt: decimal2(totalLigne(ligne)),
    ordre,
    produitId: ligne.produitId ?? null,
  };
}

// ---------------- Clients ----------------

export async function creerClient(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const nom = texte(formData, "nom");
  if (!nom) return { erreur: "Le nom est obligatoire." };
  const email = texte(formData, "email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { erreur: "Adresse e-mail invalide." };
  }
  try {
    await prisma.client.create({
      data: {
        nom,
        prenom: texte(formData, "prenom") || null,
        email: email || null,
        telephone: texte(formData, "telephone") || null,
        adresse: texte(formData, "adresse") || null,
        codePostal: texte(formData, "codePostal") || null,
        ville: texte(formData, "ville") || null,
        numeroTva: texte(formData, "numeroTva") || null,
      },
    });
  } catch {
    return { erreur: "Impossible d'enregistrer ce client. Réessayez." };
  }
  revalidatePath("/clients");
  redirect("/clients");
}

export async function modifierClient(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  const nom = texte(formData, "nom");
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Client invalide." };
  if (!nom) return { erreur: "Le nom est obligatoire." };
  const email = texte(formData, "email");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { erreur: "Adresse e-mail invalide." };
  }
  try {
    await prisma.client.update({
      where: { id },
      data: {
        nom,
        prenom: texte(formData, "prenom") || null,
        email: email || null,
        telephone: texte(formData, "telephone") || null,
        adresse: texte(formData, "adresse") || null,
        codePostal: texte(formData, "codePostal") || null,
        ville: texte(formData, "ville") || null,
        numeroTva: texte(formData, "numeroTva") || null,
      },
    });
  } catch {
    return { erreur: "Impossible d'enregistrer ce client. Réessayez." };
  }
  revalidatePath("/clients");
  revalidatePath(`/clients/${id}`);
  redirect("/clients");
}

export async function supprimerClient(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Client invalide." };
  try {
    await prisma.client.delete({ where: { id } });
  } catch {
    return {
      erreur:
        "Impossible de supprimer : ce client a des devis ou des factures.",
    };
  }
  revalidatePath("/clients");
  redirect("/clients");
}

// ---------------- Projets ----------------

const STATUTS_PROJET = ["EN_PREPARATION", "EN_COURS", "TERMINE", "ANNULE"];

export async function creerProjet(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const clientId = Number(texte(formData, "clientId"));
  const titre = texte(formData, "titre");
  const statut = texte(formData, "statut");
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (!titre) return { erreur: "Le titre est obligatoire." };
  if (!STATUTS_PROJET.includes(statut)) {
    return { erreur: "Statut de projet invalide." };
  }
  try {
    await prisma.projet.create({
      data: {
        titre,
        description: texte(formData, "description") || null,
        statut: statut as never,
        clientId,
      },
    });
  } catch {
    return { erreur: "Impossible d'enregistrer ce projet. Réessayez." };
  }
  revalidatePath("/projets");
  redirect("/projets");
}

export async function modifierProjet(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  const clientId = Number(texte(formData, "clientId"));
  const titre = texte(formData, "titre");
  const statut = texte(formData, "statut");
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Projet invalide." };
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (!titre) return { erreur: "Le titre est obligatoire." };
  if (!STATUTS_PROJET.includes(statut)) {
    return { erreur: "Statut de projet invalide." };
  }
  try {
    await prisma.projet.update({
      where: { id },
      data: {
        titre,
        description: texte(formData, "description") || null,
        statut: statut as never,
        clientId,
      },
    });
  } catch {
    return { erreur: "Impossible d'enregistrer ce projet. Réessayez." };
  }
  revalidatePath("/projets");
  revalidatePath(`/projets/${id}`);
  redirect(`/projets/${id}`);
}

export async function supprimerProjet(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Projet invalide." };
  try {
    await prisma.projet.delete({ where: { id } });
  } catch {
    return {
      erreur:
        "Impossible de supprimer : ce projet a des devis ou des factures.",
    };
  }
  revalidatePath("/projets");
  redirect("/projets");
}

// ---------------- Devis ----------------

export async function creerDevis(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const clientId = Number(texte(formData, "clientId"));
  const projetId = Number(texte(formData, "projetId"));
  const tauxTva = Number(texte(formData, "tauxTva"));
  const finaliser = texte(formData, "finalisation") === "finaliser";
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (tauxTva !== 6 && tauxTva !== 21) {
    return { erreur: "Taux de TVA invalide (6 ou 21 %)." };
  }
  const lignes = lignesDuFormulaire(formData);
  if (lignes === null) {
    return { erreur: "Les lignes du devis sont illisibles. Réessayez." };
  }
  const erreurLignes = validerLignes(lignes);
  if (erreurLignes) return { erreur: erreurLignes };
  // Totaux calculés automatiquement à partir des lignes (jamais saisis).
  const totaux = calculerTotaux(lignes);
  const dateEmission = dateFormulaire(formData, "dateEmission") ?? dateDuJour();
  // Validité par défaut : 7 jours (comme Costructor).
  const dateValidite =
    dateFormulaire(formData, "dateValidite") ??
    new Date(dateEmission.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dureeEstimee = nombre(formData, "dureeEstimee");
  const dureeUnite = texte(formData, "dureeUnite");
  const acompte = nombre(formData, "acompte");
  if (dureeEstimee !== null && dureeEstimee <= 0) {
    return { erreur: "La durée estimée doit être supérieure à 0." };
  }
  if (acompte !== null && acompte < 0) {
    return { erreur: "L'acompte ne peut pas être négatif." };
  }
  if (acompte !== null && acompte > totaux.totalTtc) {
    return { erreur: "L'acompte ne peut pas dépasser le total TTC." };
  }
  try {
    const devis = await prisma.$transaction(async (tx) => {
      const cree = await tx.devis.create({
        data: {
          numero: "TEMP",
          clientId,
          projetId:
            Number.isInteger(projetId) && projetId > 0 ? projetId : null,
          statut: finaliser ? "ENVOYE" : "BROUILLON",
          tauxTva,
          totalHt: decimal2(totaux.totalHt),
          totalTva: decimal2(totaux.totalTva),
          totalTtc: decimal2(totaux.totalTtc),
          adresseTravaux: texte(formData, "adresseTravaux") || null,
          intituleChantier: texte(formData, "intituleChantier") || null,
          dateEmission,
          dateValidite,
          visitePrealable: texte(formData, "visitePrealable") === "oui",
          debutTravaux: dateFormulaire(formData, "debutTravaux"),
          dureeEstimee,
          dureeUnite: ["HEURES", "JOURS", "SEMAINES", "MOIS"].includes(dureeUnite)
            ? dureeUnite
            : null,
          acompte: acompte === null ? null : decimal2(acompte),
          nomInterne: texte(formData, "nomInterne") || null,
          notesBasPage: texte(formData, "notesBasPage") || null,
          signatureElectronique:
            texte(formData, "signatureElectronique") === "oui",
          lignes: {
            create: lignes.map((ligne, i) => donneesLigne(ligne, i)),
          },
        },
      });
      return tx.devis.update({
        where: { id: cree.id },
        data: { numero: numeroAnnuel("DEV", cree.id) },
      });
    });
    revalidatePath("/devis");
    redirect(`/devis/${devis.id}`);
  } catch {
    return {
      erreur:
        "Impossible d'enregistrer ce devis. Vérifiez le client et le projet choisis.",
    };
  }
}

export async function modifierDevis(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  const clientId = Number(texte(formData, "clientId"));
  const projetId = Number(texte(formData, "projetId"));
  const tauxTva = Number(texte(formData, "tauxTva"));
  const finaliser = texte(formData, "finalisation") === "finaliser";
  if (!Number.isInteger(id) || id <= 0) {
    return { erreur: "Devis invalide." };
  }
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (tauxTva !== 6 && tauxTva !== 21) {
    return { erreur: "Taux de TVA invalide (6 ou 21 %)." };
  }
  const lignes = lignesDuFormulaire(formData);
  if (lignes === null) {
    return { erreur: "Les lignes du devis sont illisibles. Réessayez." };
  }
  const erreurLignes = validerLignes(lignes);
  if (erreurLignes) return { erreur: erreurLignes };
  // Totaux calculés automatiquement à partir des lignes (jamais saisis).
  const totaux = calculerTotaux(lignes);
  const dateEmission = dateFormulaire(formData, "dateEmission") ?? dateDuJour();
  // Validité par défaut : 7 jours (comme Costructor).
  const dateValidite =
    dateFormulaire(formData, "dateValidite") ??
    new Date(dateEmission.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dureeEstimee = nombre(formData, "dureeEstimee");
  const dureeUnite = texte(formData, "dureeUnite");
  const acompte = nombre(formData, "acompte");
  if (dureeEstimee !== null && dureeEstimee <= 0) {
    return { erreur: "La durée estimée doit être supérieure à 0." };
  }
  if (acompte !== null && acompte < 0) {
    return { erreur: "L'acompte ne peut pas être négatif." };
  }
  if (acompte !== null && acompte > totaux.totalTtc) {
    return { erreur: "L'acompte ne peut pas dépasser le total TTC." };
  }
  const existant = await prisma.devis.findUnique({
    where: { id },
    select: { statut: true },
  });
  if (!existant) return { erreur: "Devis introuvable." };
  // Finaliser ne change le statut que pour un devis brouillon
  // (brouillon → envoyé) ; sinon le statut actuel est conservé.
  const statut =
    finaliser && existant.statut === "BROUILLON" ? "ENVOYE" : existant.statut;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.devis.update({
        where: { id },
        data: {
          clientId,
          projetId:
            Number.isInteger(projetId) && projetId > 0 ? projetId : null,
          statut,
          tauxTva,
          totalHt: decimal2(totaux.totalHt),
          totalTva: decimal2(totaux.totalTva),
          totalTtc: decimal2(totaux.totalTtc),
          adresseTravaux: texte(formData, "adresseTravaux") || null,
          intituleChantier: texte(formData, "intituleChantier") || null,
          dateEmission,
          dateValidite,
          visitePrealable: texte(formData, "visitePrealable") === "oui",
          debutTravaux: dateFormulaire(formData, "debutTravaux"),
          dureeEstimee,
          dureeUnite: ["HEURES", "JOURS", "SEMAINES", "MOIS"].includes(dureeUnite)
            ? dureeUnite
            : null,
          acompte: acompte === null ? null : decimal2(acompte),
          nomInterne: texte(formData, "nomInterne") || null,
          notesBasPage: texte(formData, "notesBasPage") || null,
          signatureElectronique:
            texte(formData, "signatureElectronique") === "oui",
          // Les lignes existantes sont remplacées par les lignes modifiées.
          lignes: {
            deleteMany: {},
            create: lignes.map((ligne, i) => donneesLigne(ligne, i)),
          },
        },
      });
    });
  } catch {
    return {
      erreur:
        "Impossible d'enregistrer ce devis. Vérifiez le client et le projet choisis.",
    };
  }
  revalidatePath("/devis");
  revalidatePath(`/devis/${id}`);
  redirect(`/devis/${id}`);
}

const STATUTS_DEVIS = [
  "BROUILLON",
  "ENVOYE",
  "ACCEPTE",
  "A_FACTURER",
  "FACTURE",
  "REFUSE",
  "EXPIRE",
];

export async function modifierStatutDevis(formData: FormData): Promise<void> {
  const id = Number(texte(formData, "id"));
  const statut = texte(formData, "statut");
  if (!Number.isInteger(id) || id <= 0) return;
  if (!STATUTS_DEVIS.includes(statut)) return;
  await prisma.devis
    .update({ where: { id }, data: { statut: statut as never } })
    .catch(() => undefined);
  revalidatePath("/devis");
  revalidatePath(`/devis/${id}`);
}

export async function convertirDevisEnFacture(
  formData: FormData,
): Promise<void> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) redirect("/devis");
  const devis = await prisma.devis.findUnique({
    where: { id },
    include: { lignes: { orderBy: { ordre: "asc" } } },
  });
  // La facturation est possible depuis un devis envoyé, accepté ou à
  // facturer : le devis est alors automatiquement considéré comme Accepté.
  if (!devis || !["ENVOYE", "ACCEPTE", "A_FACTURER"].includes(devis.statut)) {
    redirect(`/devis/${id}`);
  }
  const facture = await prisma.$transaction(async (tx) => {
    const creee = await tx.facture.create({
      data: {
        numero: "TEMP",
        clientId: devis.clientId,
        projetId: devis.projetId,
        devisId: devis.id,
        tauxTva: devis.tauxTva,
        totalHt: devis.totalHt,
        totalTva: devis.totalTva,
        totalTtc: devis.totalTtc,
        // Échéance « À réception » par défaut (dateEcheance null).
        dateEcheance: null,
        datePrestation: devis.debutTravaux,
        lignes: {
          create: devis.lignes.map((ligne, i) => ({
            type: ligne.type,
            designation: ligne.designation,
            description: ligne.description,
            quantite: ligne.quantite,
            unite: ligne.unite,
            prixAchatHt: ligne.prixAchatHt,
            marge: ligne.marge,
            prixVenteHt: ligne.prixVenteHt,
            remise: ligne.remise,
            tauxTva: ligne.tauxTva,
            totalHt: ligne.totalHt,
            ordre: i,
            produitId: ligne.produitId,
          })),
        },
      },
    });
    await tx.devis.update({
      where: { id: devis.id },
      data: { statut: "FACTURE" },
    });
    return tx.facture.update({
      where: { id: creee.id },
      data: {
        numero: numeroAnnuel("FAC", creee.id),
        referenceStructuree: calculerReferenceStructuree(creee.id),
      },
    });
  });
  revalidatePath("/devis");
  revalidatePath("/factures");
  redirect(`/factures/${facture.id}`);
}

export async function supprimerDevis(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Devis invalide." };
  try {
    await prisma.devis.delete({ where: { id } });
  } catch {
    return { erreur: "Impossible de supprimer ce devis. Réessayez." };
  }
  revalidatePath("/devis");
  redirect("/devis");
}

// ---------------- Acomptes ----------------

// Le champ Devis.acompte est le montant convenu ; les versements effectifs
// sont enregistrés ici, un devis ou une facture pouvant en recevoir plusieurs.
export async function enregistrerAcompte(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const devisId = Number(texte(formData, "devisId"));
  const factureId = Number(texte(formData, "factureId"));
  const montant = nombre(formData, "montant");
  const aDevis = Number.isInteger(devisId) && devisId > 0;
  const aFacture = Number.isInteger(factureId) && factureId > 0;
  if (!aDevis && !aFacture) {
    return { erreur: "Acompte sans devis ni facture." };
  }
  if (montant === null || montant <= 0) {
    return { erreur: "Le montant doit être supérieur à 0." };
  }
  const dateVersement =
    dateFormulaire(formData, "dateVersement") ?? new Date();
  const methode = texte(formData, "methode") || null;
  const reference = texte(formData, "reference") || null;
  try {
    if (aDevis) {
      const devis = await prisma.devis.findUnique({
        where: { id: devisId },
        include: { acomptes: { select: { montant: true } } },
      });
      if (!devis) return { erreur: "Devis introuvable." };
      const verse = devis.acomptes.reduce(
        (somme, a) => somme + Number(a.montant),
        0,
      );
      if (arrondir2(verse + montant) > arrondir2(Number(devis.totalTtc))) {
        return {
          erreur: `Le total versé ne peut pas dépasser le total TTC du devis (${formatMontantPlafond(devis.totalTtc)}).`,
        };
      }
    }
    if (aFacture) {
      const facture = await prisma.facture.findUnique({
        where: { id: factureId },
        include: {
          acomptes: { select: { montant: true } },
          paiements: { select: { montant: true } },
          avoirs: { select: { montant: true } },
        },
      });
      if (!facture) return { erreur: "Facture introuvable." };
      const resteDu = resteAPayerFacture(facture);
      if (arrondir2(montant) > resteDu) {
        return {
          erreur: `Le montant ne peut pas dépasser le reste dû (${formatMontantPlafond(resteDu)}).`,
        };
      }
    }
    await prisma.$transaction(async (tx) => {
      await tx.acompte.create({
        data: {
          devisId: aDevis ? devisId : null,
          factureId: aFacture ? factureId : null,
          montant: decimal2(montant),
          dateVersement,
          methode,
          reference,
        },
      });
      if (aFacture) await recalculerStatutFacture(factureId, tx);
    });
  } catch {
    return { erreur: "Impossible d'enregistrer cet acompte. Réessayez." };
  }
  if (aDevis) {
    revalidatePath(`/devis/${devisId}`);
    redirect(`/devis/${devisId}`);
  }
  revalidatePath(`/factures/${factureId}`);
  redirect(`/factures/${factureId}`);
}

export async function supprimerAcompte(formData: FormData): Promise<void> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const acompte = await prisma.acompte.findUnique({ where: { id } });
  if (!acompte) return;
  await prisma.acompte.delete({ where: { id } }).catch(() => undefined);
  if (acompte.factureId) {
    await recalculerStatutFacture(acompte.factureId, prisma).catch(
      () => undefined,
    );
  }
  if (acompte.devisId) {
    revalidatePath(`/devis/${acompte.devisId}`);
    redirect(`/devis/${acompte.devisId}`);
  }
  if (acompte.factureId) {
    revalidatePath(`/factures/${acompte.factureId}`);
    redirect(`/factures/${acompte.factureId}`);
  }
}

function formatMontantPlafond(montant: unknown): string {
  return `${Number(montant).toLocaleString("fr-BE", {
    style: "currency",
    currency: "EUR",
  })}`;
}

// ---------------- Factures de situation ----------------

// Une situation génère une facture normale (donc paiements, avoirs,
// relances, UBL et référence structurée fonctionnent sans doublon).
// L'avancement saisi est cumulé (ex. 40 %, puis 70 %, puis 100 %) ;
// le montant facturé correspond à la tranche depuis la situation précédente.
export async function creerSituation(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const devisId = Number(texte(formData, "devisId"));
  const projetId = Number(texte(formData, "projetId"));
  const avancement = nombre(formData, "avancement");
  const aDevis = Number.isInteger(devisId) && devisId > 0;
  const aProjet = Number.isInteger(projetId) && projetId > 0;
  if (!aDevis && !aProjet) {
    return { erreur: "Choisissez un devis ou un projet." };
  }
  if (avancement === null || avancement <= 0 || avancement > 100) {
    return {
      erreur: "L'avancement cumulé doit être entre 0 et 100 %.",
    };
  }
  try {
    let clientId: number;
    let tauxTva: number;
    let montantHt: number;
    let precedent = 0;
    let numeroSituation = 1;
    if (aDevis) {
      const devis = await prisma.devis.findUnique({
        where: { id: devisId },
        include: {
          lignes: { orderBy: { ordre: "asc" } },
          situations: { orderBy: { avancement: "desc" }, take: 1 },
        },
      });
      if (!devis) return { erreur: "Devis introuvable." };
      clientId = devis.clientId;
      tauxTva = devis.tauxTva;
      precedent =
        devis.situations.length > 0
          ? Number(devis.situations[0].avancement)
          : 0;
      numeroSituation =
        (await prisma.situation.count({ where: { devisId } })) + 1;
      // Total HT recalculé depuis les lignes quand il y en a.
      const totalHtDevis =
        devis.lignes.length > 0
          ? calculerTotaux(
              devis.lignes.map(
                (l): LigneSaisie => ({
                  type: l.type,
                  designation: l.designation,
                  description: l.description,
                  quantite: l.quantite === null ? null : Number(l.quantite),
                  unite: l.unite,
                  prixAchatHt:
                    l.prixAchatHt === null ? null : Number(l.prixAchatHt),
                  marge: l.marge === null ? null : Number(l.marge),
                  prixVenteHt:
                    l.prixVenteHt === null ? null : Number(l.prixVenteHt),
                  remise: Number(l.remise),
                  tauxTva: l.tauxTva,
                  produitId: l.produitId,
                }),
              ),
            ).totalHt
          : Number(devis.totalHt);
      montantHt = arrondir2(
        (totalHtDevis * (avancement - precedent)) / 100,
      );
    } else {
      const projet = await prisma.projet.findUnique({
        where: { id: projetId },
        include: {
          situations: { orderBy: { avancement: "desc" }, take: 1 },
        },
      });
      if (!projet) return { erreur: "Projet introuvable." };
      clientId = projet.clientId;
      const tauxSaisi = Number(texte(formData, "tauxTva"));
      tauxTva = tauxSaisi === 6 ? 6 : 21;
      precedent =
        projet.situations.length > 0
          ? Number(projet.situations[0].avancement)
          : 0;
      numeroSituation =
        (await prisma.situation.count({ where: { projetId } })) + 1;
      const montantSaisi = nombre(formData, "montantHt");
      if (montantSaisi === null || montantSaisi <= 0) {
        return {
          erreur:
            "Indiquez le montant HT de cette situation (sans devis lié).",
        };
      }
      montantHt = arrondir2(montantSaisi);
    }
    if (avancement <= precedent) {
      return {
        erreur: `L'avancement doit dépasser ${precedent} % (dernière situation).`,
      };
    }
    if (montantHt <= 0) {
      return { erreur: "Le montant HT de cette situation est nul." };
    }
    const tranche = arrondir2(avancement - precedent);
    const montantTva = arrondir2((montantHt * tauxTva) / 100);
    const totalTtc = arrondir2(montantHt + montantTva);
    const lignesSituation: LigneSaisie[] = [
      {
        type: "SECTION",
        designation: `Situation n° ${numeroSituation} — avancement ${avancement} %`,
        tauxTva,
      },
      {
        type: "FOURNITURE",
        designation: `Travaux — avancement ${avancement} % (tranche ${tranche} %)`,
        quantite: 1,
        unite: "forfait",
        prixVenteHt: montantHt,
        remise: 0,
        tauxTva,
      },
    ];
    const facture = await prisma.$transaction(async (tx) => {
      const creee = await tx.facture.create({
        data: {
          numero: "TEMP",
          clientId,
          projetId: aProjet ? projetId : null,
          devisId: aDevis ? devisId : null,
          tauxTva,
          totalHt: decimal2(montantHt),
          totalTva: decimal2(montantTva),
          totalTtc: decimal2(totalTtc),
          dateEcheance: null,
          lignes: {
            create: lignesSituation.map((ligne, i) =>
              donneesLigne(ligne, i),
            ),
          },
        },
      });
      const factureFinale = await tx.facture.update({
        where: { id: creee.id },
        data: {
          numero: numeroAnnuel("FAC", creee.id),
          referenceStructuree: calculerReferenceStructuree(creee.id),
        },
      });
      await tx.situation.create({
        data: {
          devisId: aDevis ? devisId : null,
          projetId: aProjet ? projetId : null,
          avancement: decimal2(avancement),
          factureId: factureFinale.id,
        },
      });
      return factureFinale;
    });
    revalidatePath("/factures");
    if (aDevis) revalidatePath(`/devis/${devisId}`);
    if (aProjet) revalidatePath(`/projets/${projetId}`);
    redirect(`/factures/${facture.id}`);
  } catch {
    return {
      erreur:
        "Impossible de créer cette facture de situation. Réessayez.",
    };
  }
}

// ---------------- Avoirs ----------------

// Un avoir réduit le montant dû de la facture ; le statut de la
// facture est recalculé après chaque avoir (voir §5).
export async function creerAvoir(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const factureId = Number(texte(formData, "factureId"));
  const montant = nombre(formData, "montant");
  if (!Number.isInteger(factureId) || factureId <= 0) {
    return { erreur: "Facture invalide." };
  }
  if (montant === null || montant <= 0) {
    return { erreur: "Le montant doit être supérieur à 0." };
  }
  const dateEmission = dateFormulaire(formData, "dateEmission") ?? new Date();
  const motif = texte(formData, "motif") || null;
  try {
    const facture = await prisma.facture.findUnique({
      where: { id: factureId },
      include: {
        paiements: { select: { montant: true } },
        avoirs: { select: { montant: true } },
        acomptes: { select: { montant: true } },
      },
    });
    if (!facture) return { erreur: "Facture introuvable." };
    const resteDu = resteAPayerFacture(facture);
    if (arrondir2(montant) > resteDu) {
      return {
        erreur: `Le montant ne peut pas dépasser le reste dû (${formatMontantPlafond(resteDu)}).`,
      };
    }
    await prisma.$transaction(async (tx) => {
      const cree = await tx.avoir.create({
        data: {
          numero: "TEMP",
          factureId,
          dateEmission,
          montant: decimal2(montant),
          motif,
        },
      });
      await tx.avoir.update({
        where: { id: cree.id },
        data: { numero: numeroAnnuel("AVO", cree.id) },
      });
      await recalculerStatutFacture(factureId, tx);
    });
    revalidatePath(`/factures/${factureId}`);
    redirect(`/factures/${factureId}`);
  } catch {
    return { erreur: "Impossible d'enregistrer cet avoir. Réessayez." };
  }
}

export async function supprimerAvoir(formData: FormData): Promise<void> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const avoir = await prisma.avoir.findUnique({ where: { id } });
  if (!avoir) return;
  await prisma.avoir.delete({ where: { id } }).catch(() => undefined);
  await recalculerStatutFacture(avoir.factureId, prisma).catch(
    () => undefined,
  );
  revalidatePath(`/factures/${avoir.factureId}`);
  redirect(`/factures/${avoir.factureId}`);
}

// ---------------- Statut automatique des factures ----------------

// Recalcule le statut d'une facture depuis son solde :
// reste = total TTC − paiements − avoirs − acomptes (facture).
// ANNULEE ne change jamais ; reste ≤ 0 → PAYEE ; un paiement ou un
// acompte versé → PARTIELLEMENT_PAYEE ; sinon échéance dépassée →
// EN_RETARD ; sinon ENVOYEE (ou BROUILLON si jamais envoyée).
// À appeler après chaque paiement, acompte, avoir ou suppression.
export async function recalculerStatutFacture(
  factureId: number,
  tx: Prisma.TransactionClient,
): Promise<void> {
  const facture = await tx.facture.findUnique({
    where: { id: factureId },
    include: {
      paiements: { select: { montant: true } },
      avoirs: { select: { montant: true } },
      acomptes: { select: { montant: true } },
    },
  });
  if (!facture || facture.statut === "ANNULEE") return;
  const reste = resteAPayerFacture(facture);
  const verse = arrondir2(
    facture.paiements.reduce((somme, p) => somme + Number(p.montant), 0) +
      facture.acomptes.reduce((somme, a) => somme + Number(a.montant), 0),
  );
  let statut: string;
  if (reste <= 0) {
    statut = "PAYEE";
  } else if (verse > 0) {
    statut = "PARTIELLEMENT_PAYEE";
  } else if (
    facture.dateEcheance &&
    new Date(facture.dateEcheance) < debutDuJour()
  ) {
    statut = "EN_RETARD";
  } else if (facture.statut === "BROUILLON") {
    statut = "BROUILLON";
  } else {
    statut = "ENVOYEE";
  }
  if (statut !== facture.statut) {
    await tx.facture.update({
      where: { id: factureId },
      data: { statut: statut as never },
    });
  }
}

function debutDuJour(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// ---------------- Paiements ----------------

const MODES_PAIEMENT = ["virement", "espèces", "carte", "chèque", "autre"];

// Un paiement réduit le reste à payer de la facture ; le statut est
// recalculé automatiquement (PAYEE, PARTIELLEMENT_PAYEE…).
export async function enregistrerPaiement(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const factureId = Number(texte(formData, "factureId"));
  const montant = nombre(formData, "montant");
  if (!Number.isInteger(factureId) || factureId <= 0) {
    return { erreur: "Facture invalide." };
  }
  if (montant === null || montant <= 0) {
    return { erreur: "Le montant doit être supérieur à 0." };
  }
  const methode = texte(formData, "methode") || null;
  if (methode && !MODES_PAIEMENT.includes(methode)) {
    return { erreur: "Mode de paiement invalide." };
  }
  const datePaiement =
    dateFormulaire(formData, "datePaiement") ?? new Date();
  const reference = texte(formData, "reference") || null;
  try {
    const facture = await prisma.facture.findUnique({
      where: { id: factureId },
      include: {
        paiements: { select: { montant: true } },
        avoirs: { select: { montant: true } },
        acomptes: { select: { montant: true } },
      },
    });
    if (!facture) return { erreur: "Facture introuvable." };
    const resteDu = resteAPayerFacture(facture);
    if (arrondir2(montant) > resteDu) {
      return {
        erreur: `Le montant ne peut pas dépasser le reste dû (${formatMontantPlafond(resteDu)}).`,
      };
    }
    await prisma.$transaction(async (tx) => {
      await tx.paiement.create({
        data: {
          factureId,
          montant: decimal2(montant),
          datePaiement,
          methode,
          reference,
        },
      });
      await recalculerStatutFacture(factureId, tx);
    });
  } catch {
    return { erreur: "Impossible d'enregistrer ce paiement. Réessayez." };
  }
  revalidatePath(`/factures/${factureId}`);
  redirect(`/factures/${factureId}`);
}

export async function supprimerPaiement(formData: FormData): Promise<void> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const paiement = await prisma.paiement.findUnique({ where: { id } });
  if (!paiement) return;
  await prisma
    .$transaction(async (tx) => {
      await tx.paiement.delete({ where: { id } });
      await recalculerStatutFacture(paiement.factureId, tx);
    })
    .catch(() => undefined);
  revalidatePath(`/factures/${paiement.factureId}`);
  redirect(`/factures/${paiement.factureId}`);
}

// ---------------- Relances ----------------

const MOYENS_RELANCE = ["TELEPHONE", "EMAIL", "COURRIER"];

// Enregistre qu'une relance a été faite sur une facture impayée
// (téléphone, e-mail ou courrier). Le formulaire peut demander un
// retour vers /relances (champ caché « retour ») ; sinon on revient
// sur le détail de la facture.
export async function enregistrerRelance(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const factureId = Number(texte(formData, "factureId"));
  const moyen = texte(formData, "moyen");
  if (!Number.isInteger(factureId) || factureId <= 0) {
    return { erreur: "Facture invalide." };
  }
  if (!MOYENS_RELANCE.includes(moyen)) {
    return { erreur: "Moyen de relance invalide." };
  }
  const dateRelance =
    dateFormulaire(formData, "dateRelance") ?? new Date();
  const commentaire = texte(formData, "commentaire") || null;
  const retour = texte(formData, "retour");
  const redirection =
    retour.startsWith("/") && !retour.includes("://")
      ? retour
      : `/factures/${factureId}`;
  try {
    const facture = await prisma.facture.findUnique({
      where: { id: factureId },
      select: { id: true },
    });
    if (!facture) return { erreur: "Facture introuvable." };
    await prisma.relance.create({
      data: {
        factureId,
        dateRelance,
        moyen: moyen as never,
        commentaire,
      },
    });
  } catch {
    return { erreur: "Impossible d'enregistrer cette relance. Réessayez." };
  }
  revalidatePath(`/factures/${factureId}`);
  revalidatePath("/relances");
  redirect(redirection);
}

// ---------------- Catalogue (produits) ----------------

type ProduitSaisi =
  | { erreur: string }
  | {
      nom: string;
      reference: string | null;
      description: string | null;
      prixHt: number;
      tauxTva: number;
      unite: string;
      actif: boolean;
    };

function produitDuFormulaire(formData: FormData): ProduitSaisi {
  const nom = texte(formData, "nom");
  if (!nom) return { erreur: "Le nom est obligatoire." };
  const prixHt = nombre(formData, "prixHt");
  if (prixHt === null || prixHt < 0) {
    return { erreur: "Le prix HT doit être supérieur ou égal à 0." };
  }
  const tauxTva = Number(texte(formData, "tauxTva"));
  if (tauxTva !== 6 && tauxTva !== 21) {
    return { erreur: "Taux de TVA invalide (6 ou 21 %)." };
  }
  return {
    nom,
    reference: texte(formData, "reference") || null,
    description: texte(formData, "description") || null,
    prixHt,
    tauxTva,
    unite: texte(formData, "unite") || "pièce",
    actif: texte(formData, "actif") === "oui",
  };
}

function erreurProduit(e: unknown): EtatFormulaire {
  if (
    e instanceof Prisma.PrismaClientKnownRequestError &&
    e.code === "P2002"
  ) {
    return { erreur: "Cette référence existe déjà au catalogue." };
  }
  return { erreur: "Impossible d'enregistrer ce produit. Réessayez." };
}

export async function creerProduit(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const saisi = produitDuFormulaire(formData);
  if ("erreur" in saisi) return { erreur: saisi.erreur };
  try {
    await prisma.produit.create({
      data: {
        nom: saisi.nom,
        reference: saisi.reference,
        description: saisi.description,
        prixHt: decimal2(saisi.prixHt),
        tauxTva: saisi.tauxTva,
        unite: saisi.unite,
        actif: saisi.actif,
      },
    });
  } catch (e) {
    return erreurProduit(e);
  }
  revalidatePath("/catalogue");
  redirect("/catalogue");
}

export async function modifierProduit(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Produit invalide." };
  const saisi = produitDuFormulaire(formData);
  if ("erreur" in saisi) return { erreur: saisi.erreur };
  try {
    await prisma.produit.update({
      where: { id },
      data: {
        nom: saisi.nom,
        reference: saisi.reference,
        description: saisi.description,
        prixHt: decimal2(saisi.prixHt),
        tauxTva: saisi.tauxTva,
        unite: saisi.unite,
        actif: saisi.actif,
      },
    });
  } catch (e) {
    return erreurProduit(e);
  }
  revalidatePath("/catalogue");
  revalidatePath(`/catalogue/${id}`);
  redirect("/catalogue");
}

export async function supprimerProduit(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Produit invalide." };
  try {
    // Les lignes liées ont onDelete: SetNull : le produit disparaît
    // des lignes sans les supprimer. Préférer la bascule actif/inactif
    // quand le produit a déjà servi.
    await prisma.produit.delete({ where: { id } });
  } catch {
    return { erreur: "Impossible de supprimer ce produit. Réessayez." };
  }
  revalidatePath("/catalogue");
  redirect("/catalogue");
}

// Bascule actif / inactif : un produit inactif n'est plus proposé
// dans l'éditeur de lignes des devis et factures.
export async function basculerProduitActif(
  formData: FormData,
): Promise<void> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return;
  const produit = await prisma.produit.findUnique({
    where: { id },
    select: { actif: true },
  });
  if (!produit) return;
  await prisma.produit
    .update({ where: { id }, data: { actif: !produit.actif } })
    .catch(() => undefined);
  revalidatePath("/catalogue");
  redirect("/catalogue");
}

import { CLES_ENTREPRISE } from "@/lib/entreprise";

// ---------------- Coordonnées de l'entreprise ----------------

// Renseigne les coordonnées de l'entreprise (Paramètres). Elles
// alimentent l'export UBL (Peppol) des factures ; rien n'est codé en
// dur. IBAN et BCE sont normalisés et validés sommairement.
export async function enregistrerParametresEntreprise(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const valeurs: Record<string, string> = {};
  for (const cle of CLES_ENTREPRISE) valeurs[cle] = texte(formData, cle);
  const iban = valeurs["entreprise_iban"].replace(/\s+/g, "").toUpperCase();
  if (iban && !/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(iban)) {
    return { erreur: "L'IBAN est invalide." };
  }
  valeurs["entreprise_iban"] = iban;
  const bce = valeurs["entreprise_bce"].replace(/[\s.]/g, "");
  if (bce && !/^\d{10}$/.test(bce)) {
    return { erreur: "Le numéro BCE doit avoir 10 chiffres." };
  }
  valeurs["entreprise_bce"] = bce;
  try {
    await prisma.$transaction(
      CLES_ENTREPRISE.map((cle) =>
        prisma.setting.upsert({
          where: { cle },
          update: { valeur: valeurs[cle] },
          create: { cle, valeur: valeurs[cle] },
        }),
      ),
    );
  } catch {
    return {
      erreur: "Impossible d'enregistrer ces coordonnées. Réessayez.",
    };
  }
  revalidatePath("/parametres");
  redirect("/parametres");
}

// ---------------- Factures ----------------

export async function creerFacture(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const clientId = Number(texte(formData, "clientId"));
  const projetId = Number(texte(formData, "projetId"));
  const devisId = Number(texte(formData, "devisId"));
  const tauxTva = Number(texte(formData, "tauxTva"));
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (tauxTva !== 6 && tauxTva !== 21) {
    return { erreur: "Taux de TVA invalide (6 ou 21 %)." };
  }
  const lignes = lignesDuFormulaire(formData);
  if (lignes === null) {
    return { erreur: "Les lignes de la facture sont illisibles. Réessayez." };
  }
  const erreurLignes = validerLignes(lignes);
  if (erreurLignes) return { erreur: erreurLignes };
  const totaux = calculerTotaux(lignes);
  const dateEmission = dateFormulaire(formData, "dateEmission") ?? dateDuJour();
  // Échéance « À réception » par défaut (dateEcheance null).
  const aReception = texte(formData, "echeanceAReception") === "oui";
  const dateEcheance = aReception
    ? null
    : dateFormulaire(formData, "dateEcheance");
  const datePrestation = dateFormulaire(formData, "datePrestation");
  try {
    const facture = await prisma.$transaction(async (tx) => {
      if (Number.isInteger(devisId) && devisId > 0) {
        const devis = await tx.devis.findUnique({ where: { id: devisId } });
        if (!devis || devis.clientId !== clientId) {
          throw new Error("Devis lié invalide.");
        }
      }
      const creee = await tx.facture.create({
        data: {
          numero: "TEMP",
          clientId,
          projetId:
            Number.isInteger(projetId) && projetId > 0 ? projetId : null,
          devisId:
            Number.isInteger(devisId) && devisId > 0 ? devisId : null,
          tauxTva,
          totalHt: decimal2(totaux.totalHt),
          totalTva: decimal2(totaux.totalTva),
          totalTtc: decimal2(totaux.totalTtc),
          dateEmission,
          dateEcheance,
          datePrestation,
          numeroBonCommande: texte(formData, "numeroBonCommande") || null,
          lignes: {
            create: lignes.map((ligne, i) => donneesLigne(ligne, i)),
          },
        },
      });
      return tx.facture.update({
        where: { id: creee.id },
        data: {
          numero: numeroAnnuel("FAC", creee.id),
          referenceStructuree: calculerReferenceStructuree(creee.id),
        },
      });
    });
    revalidatePath("/factures");
    redirect(`/factures/${facture.id}`);
  } catch {
    return {
      erreur:
        "Impossible d'enregistrer cette facture. Vérifiez le client et le devis lié.",
    };
  }
}

// Statuts modifiables à la main : envoyée / annulée. Les statuts
// PAYEE, PARTIELLEMENT_PAYEE et EN_RETARD sont calculés
// automatiquement depuis le solde (recalculerStatutFacture).
const STATUTS_FACTURE = ["ENVOYEE", "ANNULEE"];

export async function modifierStatutFacture(
  formData: FormData,
): Promise<void> {
  const id = Number(texte(formData, "id"));
  const statut = texte(formData, "statut");
  if (!Number.isInteger(id) || id <= 0) return;
  if (!STATUTS_FACTURE.includes(statut)) return;
  await prisma.facture
    .update({ where: { id }, data: { statut: statut as never } })
    .catch(() => undefined);
  revalidatePath("/factures");
  revalidatePath(`/factures/${id}`);
}

export async function supprimerFacture(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const id = Number(texte(formData, "id"));
  if (!Number.isInteger(id) || id <= 0) return { erreur: "Facture invalide." };
  try {
    await prisma.facture.delete({ where: { id } });
  } catch {
    return {
      erreur:
        "Impossible de supprimer : cette facture a des paiements enregistrés.",
    };
  }
  revalidatePath("/factures");
  redirect("/factures");
}
