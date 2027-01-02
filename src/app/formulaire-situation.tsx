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
          <span className="label">
            Avancement cumulé (%) *
          </span>
          <input
            type="number"
            name="avancement"
            required
            min={avancementPrecedent + 0.01}
            max="100"
            step="0.01"
            className="input"
          />
        </label>
        {devisId === undefined && (
          <>
            <label className="block">
              <span className="label">
                Montant HT de la situation (€) *
              </span>
              <input
                type="number"
                name="montantHt"
                required
                min="0.01"
                step="0.01"
                className="input"
              />
            </label>
            <label className="block">
              <span className="label">
                Taux de TVA
              </span>
              <select
                name="tauxTva"
                defaultValue="21"
                className="input"
              >
                <option value="21">21 %</option>
                <option value="6">6 %</option>
              </select>
            </label>
          </>
        )}
      </div>

      {etat.erreur && (
        <p role="alert" className="alert-error">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="btn btn-primary"
      >
        Créer la facture de situation
      </button>
    </form>
  );
}
