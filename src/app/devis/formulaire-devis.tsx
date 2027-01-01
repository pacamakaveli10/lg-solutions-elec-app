"use client";

import { useFormState } from "react-dom";
import { creerDevis, type EtatFormulaire } from "@/lib/actions";

export type ClientChoix = {
  id: number;
  nom: string;
  prenom: string | null;
};

export default function FormulaireDevis({
  clients,
}: {
  clients: ClientChoix[];
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    creerDevis,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-slate-700">Client *</span>
        <select
          name="clientId"
          required
          defaultValue=""
          className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 focus:border-soleil focus:outline-none"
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

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Taux de TVA *
          </span>
          <select
            name="tauxTva"
            defaultValue="21"
            className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 focus:border-soleil focus:outline-none"
          >
            <option value="21">21 % (standard)</option>
            <option value="6">6 % (rénovation)</option>
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Total HT (€) *
          </span>
          <input
            type="number"
            name="totalHt"
            required
            min="0.01"
            step="0.01"
            inputMode="decimal"
            placeholder="0,00"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-sm font-medium text-slate-700">
          Valable jusqu&apos;au
        </span>
        <input
          type="date"
          name="dateValidite"
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>

      <p className="text-xs text-slate-500">
        La TVA et le total TTC sont calculés automatiquement. Les lignes
        détaillées arrivent en phase 2 (catalogue).
      </p>

      {etat.erreur && (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
      >
        Créer le devis
      </button>
    </form>
  );
}
