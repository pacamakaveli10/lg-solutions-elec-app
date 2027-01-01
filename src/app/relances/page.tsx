import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_FACTURE, LIBELLES_MOYEN_RELANCE } from "@/lib/statuts";
import { resteAPayerFacture } from "@/lib/soldes";
import FormulaireRelance from "@/app/formulaire-relance";

export const dynamic = "force-dynamic";

// Factures échues et impayées : échéance dépassée, statut envoyé,
// en retard ou partiellement payé, et reste à payer supérieur à 0.
// Triées par échéance (la plus ancienne d'abord).
export default async function Relances() {
  const debutDuJour = new Date();
  debutDuJour.setHours(0, 0, 0, 0);
  const factures = await prisma.facture.findMany({
    where: {
      dateEcheance: { lt: debutDuJour },
      statut: { in: ["ENVOYEE", "EN_RETARD", "PARTIELLEMENT_PAYEE"] },
    },
    orderBy: { dateEcheance: "asc" },
    include: {
      client: true,
      paiements: { select: { montant: true } },
      avoirs: { select: { montant: true } },
      acomptes: { select: { montant: true } },
      relances: { orderBy: { dateRelance: "desc" } },
    },
  });
  const impayees = factures.filter((f) => resteAPayerFacture(f) > 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">
        Relances ({impayees.length})
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Factures échues et impayées, triées par échéance (la plus ancienne
        d&apos;abord). Marquez chaque relance faite pour en garder
        l&apos;historique.
      </p>

      {impayees.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">
            Aucune facture échue impayée
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Toutes les factures échues sont réglées ou annulées.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {impayees.map((f) => {
            const reste = resteAPayerFacture(f);
            const derniere = f.relances[0];
            return (
              <li
                key={f.id}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/factures/${f.id}`}
                    className="font-semibold text-marine-700 underline"
                  >
                    {f.numero} — {f.client.prenom ? `${f.client.prenom} ` : ""}
                    {f.client.nom}
                  </Link>
                  <span className="rounded-full bg-soleil-50 px-2 py-0.5 text-xs font-semibold text-marine-700">
                    {LIBELLES_STATUT_FACTURE[f.statut] ?? f.statut}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Échéance : {formatDate(f.dateEcheance)} · Reste à payer :{" "}
                  <span className="font-semibold text-marine-700">
                    {formatEuros(reste)}
                  </span>{" "}
                  (total TTC {formatEuros(f.totalTtc)})
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {f.relances.length === 0
                    ? "Aucune relance faite pour l'instant."
                    : `${f.relances.length} relance${f.relances.length > 1 ? "s" : ""} — dernière le ${formatDate(derniere.dateRelance)} (${LIBELLES_MOYEN_RELANCE[derniere.moyen] ?? derniere.moyen})${derniere.commentaire ? ` : ${derniere.commentaire}` : ""}.`}
                </p>
                <FormulaireRelance factureId={f.id} retour="/relances" />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
