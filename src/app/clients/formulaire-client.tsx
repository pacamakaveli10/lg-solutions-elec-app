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
        <span className="text-sm font-medium text-slate-700">
          Nom (ou société) *
        </span>
        <input
          type="text"
          name="nom"
          required
          defaultValue={client?.nom ?? ""}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {champs.map((champ) => (
          <label key={champ.cle} className="block">
            <span className="text-sm font-medium text-slate-700">
              {champ.libelle}
            </span>
            <input
              type={champ.type ?? "text"}
              name={champ.cle}
              defaultValue={
                (client?.[champ.cle as keyof ClientFormulaire] as string) ?? ""
              }
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:border-soleil focus:outline-none"
            />
          </label>
        ))}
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
        {client ? "Enregistrer les modifications" : "Créer le client"}
      </button>
    </form>
  );
}
