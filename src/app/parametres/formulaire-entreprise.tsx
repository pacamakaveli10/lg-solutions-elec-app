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
          <span className="label">
            Nom de l&apos;entreprise *
          </span>
          <input
            type="text"
            name="entreprise_nom"
            required
            defaultValue={valeur("entreprise_nom")}
            placeholder="Ex. LG Solutions Elec"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            N° de TVA *
          </span>
          <input
            type="text"
            name="entreprise_tva"
            required
            defaultValue={valeur("entreprise_tva")}
            placeholder="Ex. BE0123456789"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            N° BCE (10 chiffres)
          </span>
          <input
            type="text"
            name="entreprise_bce"
            defaultValue={valeur("entreprise_bce")}
            placeholder="Ex. 0123456789"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">IBAN *</span>
          <input
            type="text"
            name="entreprise_iban"
            required
            defaultValue={valeur("entreprise_iban")}
            placeholder="Ex. BE00 0000 0000 0000"
            className="input"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="label">Adresse</span>
          <input
            type="text"
            name="entreprise_adresse"
            defaultValue={valeur("entreprise_adresse")}
            placeholder="Ex. Drève Richelle 1"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            Code postal
          </span>
          <input
            type="text"
            name="entreprise_code_postal"
            defaultValue={valeur("entreprise_code_postal")}
            placeholder="Ex. 1410"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">Ville</span>
          <input
            type="text"
            name="entreprise_ville"
            defaultValue={valeur("entreprise_ville")}
            placeholder="Ex. Waterloo"
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">Pays</span>
          <input
            type="text"
            name="entreprise_pays"
            defaultValue={valeur("entreprise_pays") || "Belgique"}
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">
            Téléphone
          </span>
          <input
            type="tel"
            name="entreprise_telephone"
            defaultValue={valeur("entreprise_telephone")}
            className="input"
          />
        </label>
        <label className="block">
          <span className="label">E-mail</span>
          <input
            type="email"
            name="entreprise_email"
            defaultValue={valeur("entreprise_email")}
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
        Enregistrer les coordonnées
      </button>
    </form>
  );
}
