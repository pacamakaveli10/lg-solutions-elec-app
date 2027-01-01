import FormulaireChangementPin from "./formulaire-changement-pin";

export const dynamic = "force-dynamic";

export default function Parametres() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">Paramètres</h1>
      <p className="mt-1 text-sm text-slate-600">
        Réglages du propriétaire — accessibles après connexion par code PIN.
      </p>

      <section className="mt-6 max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">
          Changer le code PIN
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Le nouveau code doit avoir 4 à 8 chiffres. L&apos;ancien code est
          demandé pour confirmer le changement.
        </p>
        <FormulaireChangementPin />
      </section>
    </div>
  );
}
