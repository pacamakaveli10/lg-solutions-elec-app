import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/format";
import { basculerProduitActif } from "@/lib/actions";

export const dynamic = "force-dynamic";

// Catalogue : liste des produits, recherche par nom ou référence,
// filtre actifs / inactifs / tous (formulaire GET).
export default async function Catalogue({
  searchParams,
}: {
  searchParams: { q?: string; actif?: string };
}) {
  const q = (searchParams.q ?? "").trim();
  const filtreActif = searchParams.actif ?? "actifs";
  const produits = await prisma.produit.findMany({
    where: {
      ...(filtreActif === "actifs"
        ? { actif: true }
        : filtreActif === "inactifs"
          ? { actif: false }
          : {}),
      ...(q
        ? {
            OR: [
              { nom: { contains: q, mode: "insensitive" } },
              { reference: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { nom: "asc" },
  });

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marine-700">
          Catalogue ({produits.length})
        </h1>
        <Link
          href="/catalogue/nouveau"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
        >
          + Nouveau produit
        </Link>
      </div>

      <form
        method="get"
        className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
      >
        <label className="block flex-1">
          <span className="text-sm font-medium text-slate-700">
            Recherche (nom ou référence)
          </span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Ex. disjoncteur, DISJ-16A…"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">État</span>
          <select
            name="actif"
            defaultValue={filtreActif}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          >
            <option value="actifs">Actifs</option>
            <option value="inactifs">Inactifs</option>
            <option value="tous">Tous</option>
          </select>
        </label>
        <button
          type="submit"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
        >
          Rechercher
        </button>
      </form>

      {produits.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">Aucun produit trouvé</p>
          <p className="mt-1 text-sm text-slate-500">
            Créez votre premier produit, ou modifiez la recherche.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {produits.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
            >
              <Link
                href={`/catalogue/${p.id}/modifier`}
                className="min-w-0 flex-1"
              >
                <span className="font-semibold text-marine-700">
                  {p.nom}
                  {p.reference ? ` — ${p.reference}` : ""}
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {formatEuros(p.prixHt)} HT · TVA {p.tauxTva} % ·{" "}
                  {p.unite}
                  {p.description ? ` · ${p.description}` : ""}
                </span>
              </Link>
              <span className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    p.actif
                      ? "bg-soleil-50 text-marine-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {p.actif ? "Actif" : "Inactif"}
                </span>
                <form action={basculerProduitActif}>
                  <input type="hidden" name="id" value={p.id} />
                  <button
                    type="submit"
                    className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-marine-700 hover:border-soleil"
                  >
                    {p.actif ? "Désactiver" : "Réactiver"}
                  </button>
                </form>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
