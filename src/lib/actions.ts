"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { calculerReferenceStructuree } from "@/lib/reference-structuree";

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

function arrondir2(n: number): number {
  return Math.round(n * 100) / 100;
}

function decimal2(n: number): Prisma.Decimal {
  return new Prisma.Decimal(n.toFixed(2));
}

function numeroAnnuel(prefixe: string, id: number): string {
  const annee = new Date().getFullYear();
  return `${prefixe}-${annee}-${String(id).padStart(4, "0")}`;
}

function totaux(totalHt: number, tauxTva: number) {
  const totalTva = arrondir2((totalHt * tauxTva) / 100);
  return { totalTva, totalTtc: arrondir2(totalHt + totalTva) };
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

// ---------------- Devis ----------------

export async function creerDevis(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const clientId = Number(texte(formData, "clientId"));
  const tauxTva = Number(texte(formData, "tauxTva"));
  const totalHt = nombre(formData, "totalHt");
  const dateValiditeBrute = texte(formData, "dateValidite");
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (tauxTva !== 6 && tauxTva !== 21) {
    return { erreur: "Taux de TVA invalide (6 ou 21 %)." };
  }
  if (totalHt === null || totalHt <= 0) {
    return { erreur: "Le total HT doit être un montant positif." };
  }
  const { totalTva, totalTtc } = totaux(totalHt, tauxTva);
  const dateValidite = dateValiditeBrute
    ? new Date(`${dateValiditeBrute}T00:00:00`)
    : null;
  try {
    const devis = await prisma.$transaction(async (tx) => {
      const cree = await tx.devis.create({
        data: {
          numero: "TEMP",
          clientId,
          tauxTva,
          totalHt: decimal2(totalHt),
          totalTva: decimal2(totalTva),
          totalTtc: decimal2(totalTtc),
          dateValidite,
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
      erreur: "Impossible d'enregistrer ce devis. Vérifiez le client choisi.",
    };
  }
}

const STATUTS_DEVIS = ["BROUILLON", "ENVOYE", "ACCEPTE", "REFUSE", "EXPIRE"];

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
  const devis = await prisma.devis.findUnique({ where: { id } });
  if (!devis || devis.statut !== "ACCEPTE") redirect(`/devis/${id}`);
  const facture = await prisma.$transaction(async (tx) => {
    const creee = await tx.facture.create({
      data: {
        numero: "TEMP",
        clientId: devis.clientId,
        projetId: devis.projetId,
        tauxTva: devis.tauxTva,
        totalHt: devis.totalHt,
        totalTva: devis.totalTva,
        totalTtc: devis.totalTtc,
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

// ---------------- Factures ----------------

export async function creerFacture(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const clientId = Number(texte(formData, "clientId"));
  const tauxTva = Number(texte(formData, "tauxTva"));
  const totalHt = nombre(formData, "totalHt");
  const dateEcheanceBrute = texte(formData, "dateEcheance");
  if (!Number.isInteger(clientId) || clientId <= 0) {
    return { erreur: "Choisissez un client." };
  }
  if (tauxTva !== 6 && tauxTva !== 21) {
    return { erreur: "Taux de TVA invalide (6 ou 21 %)." };
  }
  if (totalHt === null || totalHt <= 0) {
    return { erreur: "Le total HT doit être un montant positif." };
  }
  const { totalTva, totalTtc } = totaux(totalHt, tauxTva);
  const dateEcheance = dateEcheanceBrute
    ? new Date(`${dateEcheanceBrute}T00:00:00`)
    : null;
  try {
    const facture = await prisma.$transaction(async (tx) => {
      const creee = await tx.facture.create({
        data: {
          numero: "TEMP",
          clientId,
          tauxTva,
          totalHt: decimal2(totalHt),
          totalTva: decimal2(totalTva),
          totalTtc: decimal2(totalTtc),
          dateEcheance,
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
        "Impossible d'enregistrer cette facture. Vérifiez le client choisi.",
    };
  }
}

const STATUTS_FACTURE = ["BROUILLON", "ENVOYEE", "PAYEE", "EN_RETARD", "ANNULEE"];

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
