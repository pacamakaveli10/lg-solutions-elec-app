"use client";

import { useFormState } from "react-dom";
import {
  enregistrerParametresEntreprise,
  type EtatFormulaire,
} from "@/lib/actions";
import type { CoordonneesEntreprise } from "@/lib/entreprise";

// Coordonnées de l'entreprise : elles apparaissent sur l'export UBL
// (Peppol) des factures. Nom, TVA et IBAN au minimum — sans TVA ni
// IBAN, l'export est bloqué. À remplir par le propriétaire.
export default function FormulaireEntreprise({
  coordonnees,
}: {
  coordonnees: CoordonneesEntreprise;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    enregistrerParametresEntreprise,
    {},
  );
  const valeur = (cle: string) => coordonnees[cle] ?? "";

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Nom de l&apos;entreprise *
          </span>
          <input
            type="text"
            name="entreprise_nom"
            required
            defaultValue={valeur("entreprise_nom")}
            placeholder="Ex. LG Solutions Elec"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            N° de TVA *
          </span>
          <input
            type="text"
            name="entreprise_tva"
            required
            defaultValue={valeur("entreprise_tva")}
            placeholder="Ex. BE0123456789"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            N° BCE (10 chiffres)
          </span>
          <input
            type="text"
            name="entreprise_bce"
            defaultValue={valeur("entreprise_bce")}
            placeholder="Ex. 0123456789"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">IBAN *</span>
          <input
            type="text"
            name="entreprise_iban"
            required
            defaultValue={valeur("entreprise_iban")}
            placeholder="Ex. BE00 0000 0000 0000"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-sm font-medium text-slate-700">Adresse</span>
          <input
            type="text"
            name="entreprise_adresse"
            defaultValue={valeur("entreprise_adresse")}
            placeholder="Ex. Drève Richelle 1"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Code postal
          </span>
          <input
            type="text"
            name="entreprise_code_postal"
            defaultValue={valeur("entreprise_code_postal")}
            placeholder="Ex. 1410"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Ville</span>
          <input
            type="text"
            name="entreprise_ville"
            defaultValue={valeur("entreprise_ville")}
            placeholder="Ex. Waterloo"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Pays</span>
          <input
            type="text"
            name="entreprise_pays"
            defaultValue={valeur("entreprise_pays") || "Belgique"}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">
            Téléphone
          </span>
          <input
            type="tel"
            name="entreprise_telephone"
            defaultValue={valeur("entreprise_telephone")}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">E-mail</span>
          <input
            type="email"
            name="entreprise_email"
            defaultValue={valeur("entreprise_email")}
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
        Enregistrer les coordonnées
      </button>
    </form>
  );
}
