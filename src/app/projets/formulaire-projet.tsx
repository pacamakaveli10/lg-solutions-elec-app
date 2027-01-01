"use client";

import { useFormState } from "react-dom";
import {
  creerProjet,
  modifierProjet,
  type EtatFormulaire,
} from "@/lib/actions";
import { LIBELLES_STATUT_PROJET } from "@/lib/statuts";

export type ProjetFormulaire = {
  id: number;
  titre: string;
  description: string | null;
  statut: string;
  clientId: number;
};

export type ClientChoix = {
  id: number;
  nom: string;
  prenom: string | null;
};

const STATUTS: { valeur: string; libelle: string }[] = Object.entries(
  LIBELLES_STATUT_PROJET,
).map(([valeur, libelle]) => ({ valeur, libelle }));

export default function FormulaireProjet({
  projet,
  clients,
}: {
  projet?: ProjetFormulaire;
  clients: ClientChoix[];
}) {
  const action = projet ? modifierProjet : creerProjet;
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    action,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      {projet && <input type="hidden" name="id" value={projet.id} />}
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Client *</span>
        <select
          name="clientId"
          required
          defaultValue={projet?.clientId ?? ""}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        >
          <option value="" disabled>
            Choisissez un client
          </option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.prenom ? `${client.prenom} ` : ""}
              {client.nom}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Titre *</span>
        <input
          type="text"
          name="titre"
          required
          defaultValue={projet?.titre ?? ""}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Description</span>
        <textarea
          name="description"
          rows={3}
          defaultValue={projet?.description ?? ""}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Statut</span>
        <select
          name="statut"
          defaultValue={projet?.statut ?? "EN_PREPARATION"}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        >
          {STATUTS.map((statut) => (
            <option key={statut.valeur} value={statut.valeur}>
              {statut.libelle}
            </option>
          ))}
        </select>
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
        {projet ? "Enregistrer les modifications" : "Créer le projet"}
      </button>
    </form>
  );
}
