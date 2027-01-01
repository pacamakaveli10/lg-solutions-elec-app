import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_DEVIS } from "@/lib/statuts";
import {
  modifierStatutDevis,
  convertirDevisEnFacture,
  supprimerDevis,
} from "@/lib/actions";
import BoutonSupprimer from "@/app/bouton-supprimer";

export const dynamic = "force-dynamic";

const ACTIONS_STATUT: { statut: string; libelle: string }[] = [
  { statut: "ENVOYE", libelle: "Marquer envoyé" },
  { statut: "ACCEPTE", libelle: "Marquer accepté" },
  { statut: "REFUSE", libelle: "Marquer refusé" },
  { statut: "EXPIRE", libelle: "Marquer expiré" },
];

export default async function DevisDetail({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const devis = await prisma.devis.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!devis) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">{devis.numero}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Client :{" "}
        <Link
          href={`/clients/${devis.clientId}`}
          className="font-medium text-marine-700 underline"
        >
          {devis.client.prenom ? `${devis.client.prenom} ` : ""}
          {devis.client.nom}
        </Link>{" "}
        · Statut : {LIBELLES_STATUT_DEVIS[devis.statut] ?? devis.statut}
      </p>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Total HT</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatEuros(devis.totalHt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              TVA ({devis.tauxTva} %)
            </dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatEuros(devis.totalTva)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Total TTC</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatEuros(devis.totalTtc)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Émis le</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatDate(devis.dateEmission)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Valable jusqu&apos;au
            </dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatDate(devis.dateValidite)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6">
        <h2 className="font-semibold text-marine-700">Statut</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACTIONS_STATUT.filter(
            (action) => action.statut !== devis.statut,
          ).map((action) => (
            <form key={action.statut} action={modifierStatutDevis}>
              <input type="hidden" name="id" value={devis.id} />
              <input type="hidden" name="statut" value={action.statut} />
              <button
                type="submit"
                className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-marine-700 hover:border-soleil"
              >
                {action.libelle}
              </button>
            </form>
          ))}
        </div>
      </section>

      {devis.statut === "ACCEPTE" && (
        <section className="mt-6 rounded-lg border border-soleil-200 bg-soleil-50 p-4">
          <h2 className="font-semibold text-marine-700">
            Devis accepté : convertir en facture
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            La facture reprend les mêmes montants et reçoit automatiquement sa
            référence de paiement structurée.
          </p>
          <form action={convertirDevisEnFacture} className="mt-3">
            <input type="hidden" name="id" value={devis.id} />
            <button
              type="submit"
              className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
            >
              Convertir en facture
            </button>
          </form>
        </section>
      )}

      <BoutonSupprimer
        action={supprimerDevis}
        id={devis.id}
        libelle="Supprimer ce devis"
      />
    </div>
  );
}
