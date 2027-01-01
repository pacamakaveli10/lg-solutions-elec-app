import Link from "next/link";
import type { StatutFacture } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_FACTURE } from "@/lib/statuts";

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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marine-700">
          Factures ({factures.length})
        </h1>
        <Link
          href="/factures/nouveau"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
        >
          + Nouvelle facture
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          href="/factures"
          className={`rounded-full border px-3 py-1 font-medium ${
            statutFiltre === null
              ? "border-marine-700 bg-marine-700 text-white"
              : "border-slate-300 bg-white text-marine-700 hover:border-soleil"
          }`}
        >
          Toutes ({total})
        </Link>
        {STATUTS_FILTRE.map((statut) => (
          <Link
            key={statut}
            href={`/factures?statut=${statut}`}
            className={`rounded-full border px-3 py-1 font-medium ${
              statutFiltre === statut
                ? "border-marine-700 bg-marine-700 text-white"
                : "border-slate-300 bg-white text-marine-700 hover:border-soleil"
            }`}
          >
            {LIBELLES_STATUT_FACTURE[statut]} ({parStatut.get(statut) ?? 0})
          </Link>
        ))}
      </div>

      {factures.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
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
              className="rounded-lg border border-slate-200 bg-white shadow-sm hover:border-soleil"
            >
              <Link href={`/factures/${f.id}`} className="block p-4">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-marine-700">
                    {f.numero} — {f.client.prenom ? `${f.client.prenom} ` : ""}
                    {f.client.nom}
                  </span>
                  <span className="rounded-full bg-soleil-50 px-2 py-0.5 text-xs font-semibold text-marine-700">
                    {LIBELLES_STATUT_FACTURE[f.statut] ?? f.statut}
                  </span>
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
