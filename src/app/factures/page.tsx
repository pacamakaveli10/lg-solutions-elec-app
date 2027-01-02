import Link from "next/link";
import type { StatutFacture } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_FACTURE } from "@/lib/statuts";
import { Badge, PageHeader } from "@/app/ui";

export const dynamic = "force-dynamic";

const STATUTS_FILTRE = Object.keys(
  LIBELLES_STATUT_FACTURE,
) as StatutFacture[];

export default async function Factures({
  searchParams,
}: {
  searchParams: { statut?: string };
}) {
  const statutFiltre = STATUTS_FILTRE.includes(
    searchParams.statut as StatutFacture,
  )
    ? (searchParams.statut as StatutFacture)
    : null;
  const [factures, compteurs] = await Promise.all([
    prisma.facture.findMany({
      where: statutFiltre ? { statut: statutFiltre } : undefined,
      orderBy: { createdAt: "desc" },
      include: { client: true },
    }),
    prisma.facture.groupBy({
      by: ["statut"],
      _count: { _all: true },
    }),
  ]);
  const parStatut = new Map(
    compteurs.map((g) => [g.statut, g._count._all]),
  );
  const total = [...parStatut.values()].reduce((somme, n) => somme + n, 0);

  return (
    <div>
      <PageHeader
        titre={`Factures (${factures.length})`}
        actions={
          <Link href="/factures/nouveau" className="btn btn-primary">
            + Nouvelle facture
          </Link>
        }
      />

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          href="/factures"
          className={
            statutFiltre === null ? "filter-pill-active" : "filter-pill"
          }
        >
          Toutes ({total})
        </Link>
        {STATUTS_FILTRE.map((statut) => (
          <Link
            key={statut}
            href={`/factures?statut=${statut}`}
            className={
              statutFiltre === statut ? "filter-pill-active" : "filter-pill"
            }
          >
            {LIBELLES_STATUT_FACTURE[statut]} ({parStatut.get(statut) ?? 0})
          </Link>
        ))}
      </div>

      {factures.length === 0 ? (
        <div className="mt-6 card p-8 text-center">
          <p className="font-medium text-slate-700">Aucune facture pour le moment</p>
          <p className="mt-1 text-sm text-slate-500">
            Créez une facture directement, ou convertissez un devis accepté.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {factures.map((f) => (
            <li
              key={f.id}
              className="card card-hover"
            >
              <Link href={`/factures/${f.id}`} className="block p-4">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-navy-700">
                    {f.numero} — {f.client.prenom ? `${f.client.prenom} ` : ""}
                    {f.client.nom}
                  </span>
                  <Badge statut={f.statut} type="facture" />
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {formatEuros(f.totalTtc)} TTC (TVA {f.tauxTva} %) · émise le{" "}
                  {formatDate(f.dateEmission)}
                </span>
                {f.referenceStructuree && (
                  <span className="mt-1 block font-mono text-xs text-slate-500">
                    {f.referenceStructuree}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
