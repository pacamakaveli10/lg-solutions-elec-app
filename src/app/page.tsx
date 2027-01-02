import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { Badge, KpiCard, PageHeader } from "@/app/ui";

export const dynamic = "force-dynamic";

export default async function Accueil() {
  const [nbClients, nbDevisOuverts, impayees, derniersDevis, dernieresFactures] =
    await Promise.all([
      prisma.client.count(),
      prisma.devis.count({
        where: { statut: { in: ["BROUILLON", "ENVOYE"] } },
      }),
      prisma.facture.aggregate({
        where: { statut: { in: ["BROUILLON", "ENVOYEE", "EN_RETARD"] } },
        _count: { _all: true },
        _sum: { totalTtc: true },
      }),
      prisma.devis.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { client: true },
      }),
      prisma.facture.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { client: true },
      }),
    ]);

  const cartes = [
    {
      href: "/clients",
      titre: "Clients",
      valeur: String(nbClients),
      texte: "Voir la liste des clients",
    },
    {
      href: "/devis",
      titre: "Devis ouverts",
      valeur: String(nbDevisOuverts),
      texte: "Brouillons et devis envoyés",
    },
    {
      href: "/factures",
      titre: "Factures impayées",
      valeur: String(impayees._count._all),
      texte: "Brouillons, envoyées et en retard",
    },
    {
      href: "/factures",
      titre: "À encaisser",
      valeur: formatEuros(impayees._sum.totalTtc ?? 0),
      texte: "Total TTC des factures impayées",
    },
  ];

  return (
    <div>
      <PageHeader
        titre="Tableau de bord"
        sousTitre="Bienvenue dans votre application de gestion."
      />

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cartes.map((carte) => (
          <KpiCard
            key={carte.titre}
            href={carte.href}
            titre={carte.titre}
            valeur={carte.valeur}
            texte={carte.texte}
          />
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="font-semibold text-navy-700">Derniers devis</h2>
          {derniersDevis.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Aucun devis.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {derniersDevis.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/devis/${d.id}`}
                    className="flex items-center justify-between gap-2 py-2 text-sm hover:text-navy-700"
                  >
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {d.numero} — {d.client.nom}
                      </span>
                      <Badge statut={d.statut} type="devis" />
                      <span className="text-slate-500">
                        {formatDate(d.dateEmission)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">
                      {formatEuros(d.totalTtc)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-4">
          <h2 className="font-semibold text-navy-700">Dernières factures</h2>
          {dernieresFactures.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Aucune facture.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {dernieresFactures.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/factures/${f.id}`}
                    className="flex items-center justify-between gap-2 py-2 text-sm hover:text-navy-700"
                  >
                    <span className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {f.numero} — {f.client.nom}
                      </span>
                      <Badge statut={f.statut} type="facture" />
                      <span className="text-slate-500">
                        {formatDate(f.dateEmission)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">
                      {formatEuros(f.totalTtc)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
