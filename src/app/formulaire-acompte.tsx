"use client";

import { useFormState } from "react-dom";
import {
  enregistrerAcompte,
  type EtatFormulaire,
} from "@/lib/actions";
import { formatEuros } from "@/lib/format";

// Formulaire d'enregistrement d'un versement d'acompte, sur un devis
// ou sur une facture. Le montant ne peut pas dépasser le plafond indiqué
// (total TTC du devis, ou reste dû de la facture).
export default function FormulaireAcompte({
  devisId,
  factureId,
  plafond,
}: {
  devisId?: number;
  factureId?: number;
  plafond: number;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    enregistrerAcompte,
    {},
  );
  const aujourdHui = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      {devisId !== undefined && (
        <input type="hidden" name="devisId" value={devisId} />
      )}
      {factureId !== undefined && (
        <input type="hidden" name="factureId" value={factureId} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Montant versé (€) * — maximum {formatEuros(plafond)}
          </span>
          <input
            type="number"
            name="montant"
            required
            min="0.01"
            max={plafond}
            step="0.01"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Date du versement
          </span>
          <input
            type="date"
            name="dateVersement"
            defaultValue={aujourdHui}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Mode de paiement
          </span>
          <select
            name="methode"
            defaultValue=""
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          >
            <option value="">Non précisé</option>
            <option value="virement">Virement</option>
            <option value="espèces">Espèces</option>
            <option value="carte">Carte</option>
            <option value="chèque">Chèque</option>
            <option value="autre">Autre</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Référence (facultatif)
          </span>
          <input
            type="text"
            name="reference"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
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
        Enregistrer l&apos;acompte
      </button>
    </form>
  );
}
