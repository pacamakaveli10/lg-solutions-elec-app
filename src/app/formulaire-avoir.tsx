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
          <span className="label">
            Montant TTC (€) * — maximum {formatEuros(plafond)}
          </span>
          <input
            type="number"
            name="montant"
            required
            min="0.01"
            max={plafond}
            step="0.01"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            Date d&apos;émission
          </span>
          <input
            type="date"
            name="dateEmission"
            defaultValue={aujourdHui}
            className="input"
          />
        </label>
      </div>
      <label className="block">
        <span className="label">Motif</span>
        <input
          type="text"
          name="motif"
          placeholder="Ex. remise commerciale, travaux non réalisés…"
          className="input"
        />
      </label>

      {etat.erreur && (
        <p role="alert" className="alert-error">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="btn btn-primary"
      >
        Émettre l&apos;avoir
      </button>
    </form>
  );
}
