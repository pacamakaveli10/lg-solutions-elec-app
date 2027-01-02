"use client";

import { useFormState } from "react-dom";
import {
  enregistrerPaiement,
  type EtatFormulaire,
} from "@/lib/actions";
import { formatEuros } from "@/lib/format";

// Formulaire d'enregistrement d'un paiement sur une facture.
// Le montant ne peut pas dépasser le reste dû. Le statut de la
// facture est recalculé automatiquement après l'enregistrement.
export default function FormulairePaiement({
  factureId,
  plafond,
}: {
  factureId: number;
  plafond: number;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    enregistrerPaiement,
    {},
  );
  const aujourdHui = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="factureId" value={factureId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">
            Montant payé (€) * — maximum {formatEuros(plafond)}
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
            Date du paiement
          </span>
          <input
            type="date"
            name="datePaiement"
            defaultValue={aujourdHui}
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            Mode de paiement
          </span>
          <select
            name="methode"
            defaultValue=""
            className="input"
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
          <span className="label">
            Référence (facultatif)
          </span>
          <input
            type="text"
            name="reference"
            className="input"
          />
        </label>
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
        Enregistrer le paiement
      </button>
    </form>
  );
}
