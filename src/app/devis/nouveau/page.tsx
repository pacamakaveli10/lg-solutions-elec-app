import Link from "next/link";
import { prisma } from "@/lib/prisma";
import FormulaireDevis from "../formulaire-devis";

export const dynamic = "force-dynamic";

export default async function NouveauDevis() {
  const [clients, projets, produits] = await Promise.all([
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
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-700">Nouveau devis</h1>

      {clients.length === 0 ? (
        <div className="mt-6 card p-8 text-center">
          <p className="font-medium text-slate-700">
            Créez d&apos;abord un client
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Un devis est toujours rattaché à un client.
          </p>
          <Link
            href="/clients"
            className="btn btn-primary mt-4"
          >
            Aller aux clients
          </Link>
        </div>
      ) : (
        <section className="mt-6 max-w-4xl card p-6">
          <FormulaireDevis
            clients={clients}
            projets={projets}
            produits={produits.map((p) => ({
              ...p,
              prixHt: Number(p.prixHt),
            }))}
          />
        </section>
      )}
    </div>
  );
}
