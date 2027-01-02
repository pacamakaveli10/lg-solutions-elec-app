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
          <span className="label">
            Date de la relance
          </span>
          <input
            type="date"
            name="dateRelance"
            defaultValue={aujourdHui}
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            Moyen *
          </span>
          <select
            name="moyen"
            required
            defaultValue="TELEPHONE"
            className="input"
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
        <span className="label">
          Commentaire (facultatif)
        </span>
        <input
          type="text"
          name="commentaire"
          placeholder="Ex. message vocal laissé, promesse de paiement…"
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
        Marquer une relance faite
      </button>
    </form>
  );
}
