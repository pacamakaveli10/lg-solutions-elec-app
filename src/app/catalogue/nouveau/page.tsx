import FormulaireProduit from "../formulaire-produit";

export const dynamic = "force-dynamic";

export default function NouveauProduit() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">Nouveau produit</h1>
      <section className="mt-6 max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <FormulaireProduit />
      </section>
    </div>
  );
}
