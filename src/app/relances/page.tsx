import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_MOYEN_RELANCE } from "@/lib/statuts";
import { Badge, PageHeader } from "@/app/ui";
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
      <PageHeader
        titre={`Relances (${impayees.length})`}
        sousTitre="Factures échues et impayées, triées par échéance (la plus ancienne d'abord). Marquez chaque relance faite pour en garder l'historique."
      />

      {impayees.length === 0 ? (
        <div className="mt-6 card p-8 text-center">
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
                className="card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/factures/${f.id}`}
                    className="font-semibold text-navy-700 underline"
                  >
                    {f.numero} — {f.client.prenom ? `${f.client.prenom} ` : ""}
                    {f.client.nom}
                  </Link>
                  <Badge statut={f.statut} type="facture" />
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Échéance : {formatDate(f.dateEcheance)} · Reste à payer :{" "}
                  <span className="font-semibold text-navy-700">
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
