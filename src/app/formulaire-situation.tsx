"use client";

import { useFormState } from "react-dom";
import {
  creerSituation,
  type EtatFormulaire,
} from "@/lib/actions";
import { formatEuros } from "@/lib/format";

// Formulaire de création d'une facture de situation, sur un devis
// ou sur un projet seul. L'avancement saisi est cumulé : il doit
// dépasser l'avancement de la dernière situation.
// Sur un devis, le montant est calculé au prorata du total HT du devis ;
// sur un projet seul, le montant HT est saisi.
export default function FormulaireSituation({
  devisId,
  projetId,
  avancementPrecedent,
  totalHtDevis,
  tauxTvaDevis,
  numeroSituation,
}: {
  devisId?: number;
  projetId?: number;
  avancementPrecedent: number;
  totalHtDevis?: number | null;
  tauxTvaDevis?: number | null;
  numeroSituation: number;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    creerSituation,
    {},
  );

  return (
    <form action={formAction} className="mt-4 space-y-4">
      {devisId !== undefined && (
        <input type="hidden" name="devisId" value={devisId} />
      )}
      {projetId !== undefined && (
        <input type="hidden" name="projetId" value={projetId} />
      )}
      <p className="text-sm text-slate-600">
        Situation n° {numeroSituation} — avancement précédent :{" "}
        {avancementPrecedent} %
        {totalHtDevis !== null && totalHtDevis !== undefined && (
          <>
            {" "}· total HT du devis : {formatEuros(totalHtDevis)}
            {tauxTvaDevis !== null && tauxTvaDevis !== undefined && (
              <> (TVA {tauxTvaDevis} %)</>
            )}
          </>
        )}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Avancement cumulé (%) *
          </span>
          <input
            type="number"
            name="avancement"
            required
            min={avancementPrecedent + 0.01}
            max="100"
            step="0.01"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        {devisId === undefined && (
          <>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">
                Montant HT de la situation (€) *
              </span>
              <input
                type="number"
                name="montantHt"
                required
                min="0.01"
                step="0.01"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium text-slate-700">
                Taux de TVA
              </span>
              <select
                name="tauxTva"
                defaultValue="21"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
              >
                <option value="21">21 %</option>
                <option value="6">6 %</option>
              </select>
            </label>
          </>
        )}
      </div>

      {etat.erreur && (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
      >
        Créer la facture de situation
      </button>
    </form>
  );
}
