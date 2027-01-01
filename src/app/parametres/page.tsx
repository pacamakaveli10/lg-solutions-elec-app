import FormulaireChangementPin from "./formulaire-changement-pin";
import FormulaireEntreprise from "./formulaire-entreprise";
import { getCoordonneesEntreprise } from "@/lib/entreprise";

export const dynamic = "force-dynamic";

export default async function Parametres() {
  const coordonnees = await getCoordonneesEntreprise();

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">Paramètres</h1>
      <p className="mt-1 text-sm text-slate-600">
        Réglages du propriétaire — accessibles après connexion par code PIN.
      </p>

      <section className="mt-6 max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">
          Coordonnées de l&apos;entreprise
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ces coordonnées apparaissent sur l&apos;export UBL (Peppol) de
          vos factures. Renseignez au minimum le nom, le n° de TVA et
          l&apos;IBAN — sans TVA ni IBAN, l&apos;export est bloqué. Le
          n° BCE sert d&apos;identifiant Peppol (EndpointID, schemeID
          0208) quand il est renseigné.
        </p>
        <div className="mt-4">
          <FormulaireEntreprise coordonnees={coordonnees} />
        </div>
      </section>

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
