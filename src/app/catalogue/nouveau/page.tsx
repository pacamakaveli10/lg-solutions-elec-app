import FormulaireProduit from "../formulaire-produit";

export const dynamic = "force-dynamic";

export default function NouveauProduit() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-700">Nouveau produit</h1>
      <section className="mt-6 max-w-2xl card p-6">
        <FormulaireProduit />
      </section>
    </div>
  );
}
