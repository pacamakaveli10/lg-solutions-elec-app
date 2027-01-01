import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { LIBELLES_STATUT_DEVIS } from "@/lib/statuts";
import type { LigneSaisie } from "@/lib/lignes";
import FormulaireDevis, { type DevisExistant } from "../../formulaire-devis";

export const dynamic = "force-dynamic";

function dateChamp(d: Date | null): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

export default async function ModifierDevis({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const [devis, clients, projets, produits] = await Promise.all([
    prisma.devis.findUnique({
      where: { id },
      include: { lignes: { orderBy: { ordre: "asc" } } },
    }),
    prisma.client.findMany({
      orderBy: { nom: "asc" },
      select: { id: true, nom: true, prenom: true },
    }),
    prisma.projet.findMany({
      orderBy: { titre: "asc" },
      select: { id: true, titre: true },
    }),
    prisma.produit.findMany({
      where: { actif: true },
      orderBy: { nom: "asc" },
      select: {
        id: true,
        nom: true,
        reference: true,
        prixHt: true,
        tauxTva: true,
        unite: true,
      },
    }),
  ]);
  if (!devis) notFound();

  const lignes: LigneSaisie[] = devis.lignes.map((l) => ({
    type: l.type,
    designation: l.designation,
    description: l.description,
    quantite: l.quantite === null ? null : Number(l.quantite),
    unite: l.unite,
    prixAchatHt: l.prixAchatHt === null ? null : Number(l.prixAchatHt),
    marge: l.marge === null ? null : Number(l.marge),
    prixVenteHt: l.prixVenteHt === null ? null : Number(l.prixVenteHt),
    remise: Number(l.remise),
    tauxTva: l.tauxTva,
    produitId: l.produitId,
  }));

  const existant: DevisExistant = {
    id: devis.id,
    numero: devis.numero,
    statut: devis.statut,
    clientId: devis.clientId,
    projetId: devis.projetId,
    tauxTva: devis.tauxTva,
    adresseTravaux: devis.adresseTravaux,
    intituleChantier: devis.intituleChantier,
    dateEmission: dateChamp(devis.dateEmission) ?? "",
    dateValidite: dateChamp(devis.dateValidite),
    visitePrealable: devis.visitePrealable,
    debutTravaux: dateChamp(devis.debutTravaux),
    dureeEstimee: devis.dureeEstimee,
    dureeUnite: devis.dureeUnite,
    acompte: devis.acompte === null ? null : Number(devis.acompte),
    nomInterne: devis.nomInterne,
    notesBasPage: devis.notesBasPage,
    signatureElectronique: devis.signatureElectronique,
    totalTtc: Number(devis.totalTtc),
    lignes,
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">
        Modifier le devis {devis.numero}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Statut actuel :{" "}
        {LIBELLES_STATUT_DEVIS[devis.statut] ?? devis.statut} — la
        modification sera confirmée avant l&apos;enregistrement.
      </p>

      <section className="mt-6 max-w-4xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <FormulaireDevis
          clients={clients}
          projets={projets}
          produits={produits.map((p) => ({
            ...p,
            prixHt: Number(p.prixHt),
          }))}
          devis={existant}
        />
      </section>
    </div>
  );
}
