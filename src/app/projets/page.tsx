import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/format";
import { LIBELLES_STATUT_PROJET } from "@/lib/statuts";

export const dynamic = "force-dynamic";

export default async function Projets() {
  const projets = await prisma.projet.findMany({
    orderBy: { titre: "asc" },
    include: {
      client: true,
      _count: { select: { devis: true, factures: true } },
      factures: { select: { totalTtc: true } },
    },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-marine-700">
          Projets ({projets.length})
        </h1>
        <Link
          href="/projets/nouveau"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
        >
          Nouveau projet
        </Link>
      </div>

      {projets.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">Aucun projet pour le moment</p>
          <p className="mt-1 text-sm text-slate-500">
            Créez votre premier projet pour regrouper devis et factures d&apos;un
            chantier.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {projets.map((projet) => {
            const totalFacture = projet.factures.reduce(
              (somme, f) => somme + Number(f.totalTtc),
              0,
            );
            return (
              <li
                key={projet.id}
                className="rounded-lg border border-slate-200 bg-white shadow-sm hover:border-soleil"
              >
                <Link href={`/projets/${projet.id}`} className="block p-4">
                  <span className="font-semibold text-marine-700">
                    {projet.titre}
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">
                    {projet.client.prenom ? `${projet.client.prenom} ` : ""}
                    {projet.client.nom} ·{" "}
                    {LIBELLES_STATUT_PROJET[projet.statut] ?? projet.statut}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {projet._count.devis} devis · {projet._count.factures}{" "}
                    factures · {formatEuros(totalFacture)} TTC facturé
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
