import Link from "next/link";
import { prisma } from "@/lib/prisma";
import FormulaireFacture from "../formulaire-facture";

export const dynamic = "force-dynamic";

export default async function NouvelleFacture() {
  const [clients, projets, produits, devis] = await Promise.all([
    prisma.client.findMany({
      orderBy: { nom: "asc" },
      select: { id: true, nom: true, prenom: true },
    }),
    prisma.projet.findMany({
      orderBy: { titre: "asc" },
      select: { id: true, titre: true },
    }),
    prisma.produit.findMany({
      where: { actif: true },
      orderBy: { nom: "asc" },
      select: {
        id: true,
        nom: true,
        reference: true,
        prixHt: true,
        tauxTva: true,
        unite: true,
      },
    }),
    prisma.devis.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, numero: true },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">Nouvelle facture</h1>

      {clients.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">
            Créez d&apos;abord un client
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Une facture est toujours rattachée à un client.
          </p>
          <Link
            href="/clients"
            className="mt-4 inline-block rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
          >
            Aller aux clients
          </Link>
        </div>
      ) : (
        <section className="mt-6 max-w-4xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <FormulaireFacture
            clients={clients}
            projets={projets}
            produits={produits.map((p) => ({
              ...p,
              prixHt: Number(p.prixHt),
            }))}
            devis={devis}
          />
        </section>
      )}
    </div>
  );
}
