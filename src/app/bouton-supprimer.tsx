"use client";

import { useFormState } from "react-dom";
import type { EtatFormulaire } from "@/lib/actions";

// Bouton de suppression avec confirmation. L'action serveur passée en
// propriété renvoie une erreur affichée ici (ex. client avec des devis).
export default function BoutonSupprimer({
  action,
  id,
  libelle,
}: {
  action: (
    etat: EtatFormulaire,
    formData: FormData,
  ) => Promise<EtatFormulaire>;
  id: number;
  libelle: string;
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    action,
    {},
  );

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (
          !window.confirm(
            "Supprimer définitivement ? Cette action ne peut pas être annulée.",
          )
        ) {
          e.preventDefault();
        }
      }}
      className="mt-6"
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        {libelle}
      </button>
      {etat.erreur && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
