"use client";

import { useFormState } from "react-dom";
import {
  enregistrerRelance,
  type EtatFormulaire,
} from "@/lib/actions";
import { LIBELLES_MOYEN_RELANCE } from "@/lib/statuts";

// Formulaire « Marquer une relance faite » : date, moyen
// (téléphone, e-mail, courrier) et commentaire. Utilisé sur le détail
// d'une facture et sur la page des relances (champ « retour »).
export default function FormulaireRelance({
  factureId,
  retour,
}: {
  factureId: number;
  retour?: string;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    enregistrerRelance,
    {},
  );
  const aujourdHui = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="factureId" value={factureId} />
      {retour !== undefined && (
        <input type="hidden" name="retour" value={retour} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Date de la relance
          </span>
          <input
            type="date"
            name="dateRelance"
            defaultValue={aujourdHui}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Moyen *
          </span>
          <select
            name="moyen"
            required
            defaultValue="TELEPHONE"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          >
            {Object.entries(LIBELLES_MOYEN_RELANCE).map(
              ([valeur, libelle]) => (
                <option key={valeur} value={valeur}>
                  {libelle}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">
          Commentaire (facultatif)
        </span>
        <input
          type="text"
          name="commentaire"
          placeholder="Ex. message vocal laissé, promesse de paiement…"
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
        Marquer une relance faite
      </button>
    </form>
  );
}
