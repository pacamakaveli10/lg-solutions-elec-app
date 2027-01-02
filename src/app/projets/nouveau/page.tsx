import Link from "next/link";
import { prisma } from "@/lib/prisma";
import FormulaireProjet from "../formulaire-projet";

export const dynamic = "force-dynamic";

export default async function NouveauProjet() {
  const clients = await prisma.client.findMany({
    orderBy: { nom: "asc" },
    select: { id: true, nom: true, prenom: true },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-700">Nouveau projet</h1>

      {clients.length === 0 ? (
        <div className="mt-6 card p-8 text-center">
          <p className="font-medium text-slate-700">
            Créez d&apos;abord un client
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Un projet est toujours rattaché à un client.
          </p>
          <Link
            href="/clients"
            className="btn btn-primary mt-4"
          >
            Aller aux clients
          </Link>
        </div>
      ) : (
        <section className="mt-6 max-w-2xl card p-6">
          <FormulaireProjet clients={clients} />
        </section>
      )}
    </div>
  );
}
