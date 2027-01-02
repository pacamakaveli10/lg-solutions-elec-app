import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatEuros } from "@/lib/format";
import { basculerProduitActif } from "@/lib/actions";
import { PageHeader } from "@/app/ui";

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
      <PageHeader
        titre={`Catalogue (${produits.length})`}
        actions={
          <Link href="/catalogue/nouveau" className="btn btn-primary">
            + Nouveau produit
          </Link>
        }
      />

      <form
        method="get"
        className="mt-4 flex flex-wrap items-end gap-3 card p-4"
      >
        <label className="block flex-1">
          <span className="label">
            Recherche (nom ou référence)
          </span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Ex. disjoncteur, DISJ-16A…"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">État</span>
          <select
            name="actif"
            defaultValue={filtreActif}
            className="input"
          >
            <option value="actifs">Actifs</option>
            <option value="inactifs">Inactifs</option>
            <option value="tous">Tous</option>
          </select>
        </label>
        <button
          type="submit"
          className="btn btn-primary"
        >
          Rechercher
        </button>
      </form>

      {produits.length === 0 ? (
        <div className="mt-6 card p-8 text-center">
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
              className="flex flex-wrap items-center justify-between gap-3 card p-4"
            >
              <Link
                href={`/catalogue/${p.id}/modifier`}
                className="min-w-0 flex-1"
              >
                <span className="font-semibold text-navy-700">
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
                  className={`badge ${p.actif ? "badge-vert" : "badge-gris"}`}
                >
                  {p.actif ? "Actif" : "Inactif"}
                </span>
                <form action={basculerProduitActif}>
                  <input type="hidden" name="id" value={p.id} />
                  <button
                    type="submit"
                    className="btn btn-secondary btn-sm"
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
