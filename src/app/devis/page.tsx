import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_DEVIS } from "@/lib/statuts";

export const dynamic = "force-dynamic";

// Filtres façon Costructor, avec compteurs.
const FILTRES: { cle: string; libelle: string; statuts: string[] | null }[] = [
  { cle: "tous", libelle: "Tous", statuts: null },
  { cle: "brouillons", libelle: "Brouillons", statuts: ["BROUILLON"] },
  {
    cle: "attente",
    libelle: "Envoyés / En attente",
    statuts: ["ENVOYE"],
  },
  {
    cle: "a-facturer",
    libelle: "À facturer",
    statuts: ["ACCEPTE", "A_FACTURER"],
  },
  { cle: "factures", libelle: "Facturés", statuts: ["FACTURE"] },
  {
    cle: "refuses",
    libelle: "Refusés / Perdus",
    statuts: ["REFUSE", "EXPIRE"],
  },
];

export default async function Devis({
  searchParams,
}: {
  searchParams: { filtre?: string; q?: string };
}) {
  const filtreCle = searchParams.filtre ?? "tous";
  const filtre =
    FILTRES.find((f) => f.cle === filtreCle) ?? FILTRES[0];
  const recherche = (searchParams.q ?? "").trim();

  const tous = await prisma.devis.findMany({
    orderBy: { createdAt: "desc" },
    include: { client: true },
  });

  const compteurs = new Map<string, number>();
  for (const f of FILTRES) {
    compteurs.set(
      f.cle,
      f.statuts === null
        ? tous.length
        : tous.filter((d) => f.statuts!.includes(d.statut)).length,
    );
  }

  const devis = tous.filter((d) => {
    if (filtre.statuts && !filtre.statuts.includes(d.statut)) return false;
    if (!recherche) return true;
    const cible = `${d.numero} ${d.client.prenom ?? ""} ${d.client.nom} ${d.intituleChantier ?? ""}`.toLowerCase();
    return cible.includes(recherche.toLowerCase());
  });

  const lienFiltre = (cle: string) => {
    const params = new URLSearchParams();
    if (cle !== "tous") params.set("filtre", cle);
    if (recherche) params.set("q", recherche);
    const query = params.toString();
    return query ? `/devis?${query}` : "/devis";
  };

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

      <form action="/devis" method="get" className="mt-4 flex gap-2">
        {filtreCle !== "tous" && (
          <input type="hidden" name="filtre" value={filtreCle} />
        )}
        <input
          type="search"
          name="q"
          defaultValue={recherche}
          placeholder="Rechercher par numéro ou client…"
          className="w-full max-w-sm rounded border border-slate-300 px-3 py-2 text-sm focus:border-soleil focus:outline-none"
        />
        <button
          type="submit"
          className="rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-marine-700 hover:border-soleil"
        >
          Rechercher
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {FILTRES.map((f) => (
          <Link
            key={f.cle}
            href={lienFiltre(f.cle)}
            className={
              f.cle === filtre.cle
                ? "rounded-full bg-marine-700 px-3 py-1 text-xs font-semibold text-white"
                : "rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-marine-700 hover:border-soleil"
            }
          >
            {f.libelle} ({compteurs.get(f.cle) ?? 0})
          </Link>
        ))}
      </div>

      {devis.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">Aucun devis pour ce filtre</p>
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
                  {formatEuros(d.totalTtc)} TTC · émis le{" "}
                  {formatDate(d.dateEmission)}
                  {d.dateValidite
                    ? ` · valable jusqu'au ${formatDate(d.dateValidite)}`
                    : ""}
                  {d.intituleChantier ? ` · ${d.intituleChantier}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
