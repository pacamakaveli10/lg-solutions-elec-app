import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import FormulaireProduit from "../../formulaire-produit";
import BoutonSupprimer from "@/app/bouton-supprimer";
import { supprimerProduit } from "@/lib/actions";

export const dynamic = "force-dynamic";

export default async function ModifierProduit({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const produit = await prisma.produit.findUnique({ where: { id } });
  if (!produit) notFound();

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">
        Modifier le produit
      </h1>
      <section className="mt-6 max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <FormulaireProduit
          produit={{
            id: produit.id,
            nom: produit.nom,
            reference: produit.reference,
            description: produit.description,
            prixHt: Number(produit.prixHt),
            tauxTva: produit.tauxTva,
            unite: produit.unite,
            actif: produit.actif,
          }}
        />
      </section>
      <p className="mt-4 max-w-2xl text-sm text-slate-500">
        La suppression retire le produit des lignes existantes (elles
        gardent leur désignation et leur prix). Préférez la désactivation
        quand le produit a déjà servi.
      </p>
      <BoutonSupprimer
        action={supprimerProduit}
        id={produit.id}
        libelle="Supprimer ce produit"
      />
    </div>
  );
}
