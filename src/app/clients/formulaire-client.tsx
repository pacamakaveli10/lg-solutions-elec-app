"use client";

import { useFormState } from "react-dom";
import {
  creerClient,
  modifierClient,
  type EtatFormulaire,
} from "@/lib/actions";

export type ClientFormulaire = {
  id: number;
  nom: string;
  prenom: string | null;
  email: string | null;
  telephone: string | null;
  adresse: string | null;
  codePostal: string | null;
  ville: string | null;
  numeroTva: string | null;
};

const champs: { cle: string; libelle: string; type?: string }[] = [
  { cle: "prenom", libelle: "Prénom" },
  { cle: "email", libelle: "E-mail", type: "email" },
  { cle: "telephone", libelle: "Téléphone", type: "tel" },
  { cle: "adresse", libelle: "Adresse" },
  { cle: "codePostal", libelle: "Code postal" },
  { cle: "ville", libelle: "Ville" },
  { cle: "numeroTva", libelle: "N° TVA" },
];

export default function FormulaireClient({
  client,
}: {
  client?: ClientFormulaire;
}) {
  const action = client ? modifierClient : creerClient;
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    action,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      {client && <input type="hidden" name="id" value={client.id} />}
      <label className="block">
        <span className="label">
          Nom (ou société) *
        </span>
        <input
          type="text"
          name="nom"
          required
          defaultValue={client?.nom ?? ""}
          className="input"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {champs.map((champ) => (
          <label key={champ.cle} className="block">
            <span className="label">
              {champ.libelle}
            </span>
            <input
              type={champ.type ?? "text"}
              name={champ.cle}
              defaultValue={
                (client?.[champ.cle as keyof ClientFormulaire] as string) ?? ""
              }
              className="input"
            />
          </label>
        ))}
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
        {client ? "Enregistrer les modifications" : "Créer le client"}
      </button>
    </form>
  );
}
