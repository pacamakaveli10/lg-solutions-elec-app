import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_DEVIS, LIBELLES_STATUT_FACTURE } from "@/lib/statuts";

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
      <h1 className="text-2xl font-bold text-marine-700">Tableau de bord</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bienvenue dans votre application de gestion.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cartes.map((carte) => (
          <Link
            key={carte.titre}
            href={carte.href}
            className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-soleil"
          >
            <p className="text-sm font-medium text-slate-500">{carte.titre}</p>
            <p className="mt-1 text-3xl font-bold text-marine-700">
              {carte.valeur}
            </p>
            <p className="mt-2 text-xs text-slate-500">{carte.texte}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-marine-700">Derniers devis</h2>
          {derniersDevis.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Aucun devis.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {derniersDevis.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/devis/${d.id}`}
                    className="flex items-center justify-between gap-2 py-2 text-sm hover:text-marine-700"
                  >
                    <span>
                      {d.numero} — {d.client.nom}
                      <span className="text-slate-500">
                        {" "}
                        · {LIBELLES_STATUT_DEVIS[d.statut] ?? d.statut} ·{" "}
                        {formatDate(d.dateEmission)}
                      </span>
                    </span>
                    <span className="font-semibold">
                      {formatEuros(d.totalTtc)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-marine-700">Dernières factures</h2>
          {dernieresFactures.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">Aucune facture.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-100">
              {dernieresFactures.map((f) => (
                <li key={f.id}>
                  <Link
                    href={`/factures/${f.id}`}
                    className="flex items-center justify-between gap-2 py-2 text-sm hover:text-marine-700"
                  >
                    <span>
                      {f.numero} — {f.client.nom}
                      <span className="text-slate-500">
                        {" "}
                        · {LIBELLES_STATUT_FACTURE[f.statut] ?? f.statut} ·{" "}
                        {formatDate(f.dateEmission)}
                      </span>
                    </span>
                    <span className="font-semibold">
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
