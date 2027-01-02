import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import FormulaireProjet from "../../formulaire-projet";

export const dynamic = "force-dynamic";

export default async function ModifierProjet({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const [projet, clients] = await Promise.all([
    prisma.projet.findUnique({ where: { id } }),
    prisma.client.findMany({
      orderBy: { nom: "asc" },
      select: { id: true, nom: true, prenom: true },
    }),
  ]);
  if (!projet) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-700">
        Modifier le projet
      </h1>
      <section className="mt-6 max-w-2xl card p-6">
        <FormulaireProjet projet={projet} clients={clients} />
      </section>
    </div>
  );
}
