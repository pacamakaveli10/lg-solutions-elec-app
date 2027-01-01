import Link from "next/link";
import { prisma } from "@/lib/prisma";
import FormulaireClient from "./formulaire-client";

export const dynamic = "force-dynamic";

export default async function Clients() {
  const clients = await prisma.client.findMany({
    orderBy: { nom: "asc" },
    include: { _count: { select: { devis: true, factures: true } } },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">
        Clients ({clients.length})
      </h1>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">Nouveau client</h2>
        <div className="mt-4">
          <FormulaireClient />
        </div>
      </section>

      {clients.length === 0 ? (
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="font-medium text-slate-700">Aucun client pour le moment</p>
          <p className="mt-1 text-sm text-slate-500">
            Créez votre premier client avec le formulaire ci-dessus.
          </p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {clients.map((client) => (
            <li
              key={client.id}
              className="rounded-lg border border-slate-200 bg-white shadow-sm hover:border-soleil"
            >
              <Link href={`/clients/${client.id}`} className="block p-4">
                <span className="font-semibold text-marine-700">
                  {client.prenom ? `${client.prenom} ` : ""}
                  {client.nom}
                </span>
                <span className="mt-1 block text-sm text-slate-600">
                  {[client.ville, client.telephone, client.email]
                    .filter(Boolean)
                    .join(" · ") || "Aucune coordonnée"}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  {client._count.devis} devis · {client._count.factures}{" "}
                  factures
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
