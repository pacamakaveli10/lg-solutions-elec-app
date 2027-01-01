"use client";

import { useFormState } from "react-dom";
import {
  creerAvoir,
  type EtatFormulaire,
} from "@/lib/actions";
import { formatEuros } from "@/lib/format";

// Formulaire d'émission d'un avoir sur une facture. Le montant TTC ne
// peut pas dépasser le reste dû (total TTC − paiements − avoirs − acomptes).
export default function FormulaireAvoir({
  factureId,
  plafond,
}: {
  factureId: number;
  plafond: number;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    creerAvoir,
    {},
  );
  const aujourdHui = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="factureId" value={factureId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Montant TTC (€) * — maximum {formatEuros(plafond)}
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
            Date d&apos;émission
          </span>
          <input
            type="date"
            name="dateEmission"
            defaultValue={aujourdHui}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Motif</span>
        <input
          type="text"
          name="motif"
          placeholder="Ex. remise commerciale, travaux non réalisés…"
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>

      {etat.erreur && (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
      >
        Émettre l&apos;avoir
      </button>
    </form>
  );
}
