import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/format";
import { Badge, PageHeader } from "@/app/ui";

export const dynamic = "force-dynamic";

export default async function Projets() {
  const projets = await prisma.projet.findMany({
    orderBy: { titre: "asc" },
    include: {
      client: true,
      _count: { select: { devis: true, factures: true } },
      factures: { select: { totalTtc: true } },
      situations: { select: { avancement: true } },
    },
  });

  return (
    <div>
      <PageHeader
        titre={`Projets (${projets.length})`}
        actions={
          <Link href="/projets/nouveau" className="btn btn-primary">
            Nouveau projet
          </Link>
        }
      />

      {projets.length === 0 ? (
        <div className="mt-6 card p-8 text-center">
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
            const avancement =
              projet.situations.length > 0
                ? Math.max(
                    ...projet.situations.map((s) => Number(s.avancement)),
                  )
                : 0;
            return (
              <li
                key={projet.id}
                className="card card-hover"
              >
                <Link href={`/projets/${projet.id}`} className="block p-4">
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-navy-700">
                      {projet.titre}
                    </span>
                    <Badge statut={projet.statut} type="projet" />
                  </span>
                  <span className="mt-1 block text-sm text-slate-600">
                    {projet.client.prenom ? `${projet.client.prenom} ` : ""}
                    {projet.client.nom}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {projet._count.devis} devis · {projet._count.factures}{" "}
                    factures · {formatEuros(totalFacture)} TTC facturé
                  </span>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="progress flex-1">
                      <div
                        className="progress-bar"
                        style={{ width: `${avancement} %` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-navy-700">
                      {avancement} %
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
