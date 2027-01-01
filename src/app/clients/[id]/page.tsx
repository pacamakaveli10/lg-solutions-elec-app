import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { supprimerClient } from "@/lib/actions";
import FormulaireClient from "../formulaire-client";
import BoutonSupprimer from "@/app/bouton-supprimer";

export const dynamic = "force-dynamic";

export default async function ClientDetail({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">
        {client.prenom ? `${client.prenom} ` : ""}
        {client.nom}
      </h1>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <FormulaireClient client={client} />
      </section>

      <BoutonSupprimer
        action={supprimerClient}
        id={id}
        libelle="Supprimer ce client"
      />
    </div>
  );
}
