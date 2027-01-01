import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_DEVIS } from "@/lib/statuts";

export const dynamic = "force-dynamic";

export default async function Devis() {
  const devis = await prisma.devis.findMany({
    orderBy: { createdAt: "desc" },
    include: { client: true },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marine-700">
          Devis ({devis.length})
        </h1>
        <Link
          href="/devis/nouveau"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
        >
          + Nouveau devis
        </Link>
      </div>

      {devis.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">Aucun devis pour le moment</p>
          <p className="mt-1 text-sm text-slate-500">
            Créez votre premier devis : il pourra ensuite être converti en
            facture.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {devis.map((d) => (
            <li
              key={d.id}
              className="rounded-lg border border-slate-200 bg-white shadow-sm hover:border-soleil"
            >
              <Link href={`/devis/${d.id}`} className="block p-4">
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-marine-700">
                    {d.numero} — {d.client.prenom ? `${d.client.prenom} ` : ""}
                    {d.client.nom}
                  </span>
                  <span className="rounded-full bg-soleil-50 px-2 py-0.5 text-xs font-semibold text-marine-700">
                    {LIBELLES_STATUT_DEVIS[d.statut] ?? d.statut}
                  </span>
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {formatEuros(d.totalTtc)} TTC (TVA {d.tauxTva} %) · émis le{" "}
                  {formatDate(d.dateEmission)}
                  {d.dateValidite
                    ? ` · valable jusqu'au ${formatDate(d.dateValidite)}`
                    : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
