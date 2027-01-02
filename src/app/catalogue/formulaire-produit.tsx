"use client";

import { useFormState } from "react-dom";
import {
  creerProduit,
  modifierProduit,
  type EtatFormulaire,
} from "@/lib/actions";

export type ProduitFormulaire = {
  id: number;
  nom: string;
  reference: string | null;
  description: string | null;
  prixHt: number;
  tauxTva: number;
  unite: string;
  actif: boolean;
};

// Formulaire produit : nom, référence unique, description, prix HT,
// TVA 6 ou 21 %, unité, actif. Création ou modification.
export default function FormulaireProduit({
  produit,
}: {
  produit?: ProduitFormulaire;
}) {
  const action = produit ? modifierProduit : creerProduit;
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    action,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      {produit && <input type="hidden" name="id" value={produit.id} />}
      <label className="block">
        <span className="label">Nom *</span>
        <input
          type="text"
          name="nom"
          required
          defaultValue={produit?.nom ?? ""}
          placeholder="Ex. Disjoncteur 16 A"
          className="input"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label">
            Référence (unique)
          </span>
          <input
            type="text"
            name="reference"
            defaultValue={produit?.reference ?? ""}
            placeholder="Ex. DISJ-16A"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">Unité</span>
          <input
            type="text"
            name="unite"
            defaultValue={produit?.unite ?? "pièce"}
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            Prix HT (€) *
          </span>
          <input
            type="number"
            name="prixHt"
            required
            min="0"
            step="0.01"
            defaultValue={produit?.prixHt ?? ""}
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">TVA *</span>
          <select
            name="tauxTva"
            required
            defaultValue={produit?.tauxTva ?? 21}
            className="input"
          >
            <option value="6">6 %</option>
            <option value="21">21 %</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="label">Description</span>
        <textarea
          name="description"
          rows={3}
          defaultValue={produit?.description ?? ""}
          className="input"
        />
      </label>
      <label className="flex items-center gap-2 label">
        <input
          type="checkbox"
          name="actif"
          value="oui"
          defaultChecked={produit ? produit.actif : true}
          className="h-4 w-4"
        />
        Produit actif (proposé dans l&apos;éditeur de lignes)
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
        {produit ? "Enregistrer le produit" : "Créer le produit"}
      </button>
    </form>
  );
}
