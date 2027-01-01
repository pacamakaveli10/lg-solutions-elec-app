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
        <span className="text-sm font-medium text-slate-700">Nom *</span>
        <input
          type="text"
          name="nom"
          required
          defaultValue={produit?.nom ?? ""}
          placeholder="Ex. Disjoncteur 16 A"
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Référence (unique)
          </span>
          <input
            type="text"
            name="reference"
            defaultValue={produit?.reference ?? ""}
            placeholder="Ex. DISJ-16A"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Unité</span>
          <input
            type="text"
            name="unite"
            defaultValue={produit?.unite ?? "pièce"}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Prix HT (€) *
          </span>
          <input
            type="number"
            name="prixHt"
            required
            min="0"
            step="0.01"
            defaultValue={produit?.prixHt ?? ""}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">TVA *</span>
          <select
            name="tauxTva"
            required
            defaultValue={produit?.tauxTva ?? 21}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          >
            <option value="6">6 %</option>
            <option value="21">21 %</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Description</span>
        <textarea
          name="description"
          rows={3}
          defaultValue={produit?.description ?? ""}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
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
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
      >
        {produit ? "Enregistrer le produit" : "Créer le produit"}
      </button>
    </form>
  );
}
