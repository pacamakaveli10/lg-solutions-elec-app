import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_FACTURE } from "@/lib/statuts";
import { modifierStatutFacture, supprimerFacture } from "@/lib/actions";
import BoutonSupprimer from "@/app/bouton-supprimer";

export const dynamic = "force-dynamic";

const ACTIONS_STATUT: { statut: string; libelle: string }[] = [
  { statut: "ENVOYEE", libelle: "Marquer envoyée" },
  { statut: "PAYEE", libelle: "Marquer payée" },
  { statut: "EN_RETARD", libelle: "Marquer en retard" },
  { statut: "ANNULEE", libelle: "Marquer annulée" },
];

export default async function FactureDetail({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const facture = await prisma.facture.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!facture) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">{facture.numero}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Client :{" "}
        <Link
          href={`/clients/${facture.clientId}`}
          className="font-medium text-marine-700 underline"
        >
          {facture.client.prenom ? `${facture.client.prenom} ` : ""}
          {facture.client.nom}
        </Link>{" "}
        · Statut :{" "}
        {LIBELLES_STATUT_FACTURE[facture.statut] ?? facture.statut}
      </p>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Total HT</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatEuros(facture.totalHt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              TVA ({facture.tauxTva} %)
            </dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatEuros(facture.totalTva)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Total TTC</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatEuros(facture.totalTtc)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Émise le</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatDate(facture.dateEmission)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Échéance</dt>
            <dd className="text-lg font-semibold text-marine-700">
              {formatDate(facture.dateEcheance)}
            </dd>
          </div>
        </dl>
        {facture.referenceStructuree && (
          <div className="mt-4 rounded bg-soleil-50 p-3">
            <p className="text-xs font-medium text-slate-500">
              Référence de paiement structurée
            </p>
            <p className="font-mono text-base font-semibold text-marine-700">
              {facture.referenceStructuree}
            </p>
          </div>
        )}
      </section>

      <section className="mt-6">
        <h2 className="font-semibold text-marine-700">Statut</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACTIONS_STATUT.filter(
            (action) => action.statut !== facture.statut,
          ).map((action) => (
            <form key={action.statut} action={modifierStatutFacture}>
              <input type="hidden" name="id" value={facture.id} />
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
        <p className="mt-2 text-xs text-slate-500">
          Le suivi des paiements et les relances arrivent en phase 2.
        </p>
      </section>

      <BoutonSupprimer
        action={supprimerFacture}
        id={facture.id}
        libelle="Supprimer cette facture"
      />
    </div>
  );
}
