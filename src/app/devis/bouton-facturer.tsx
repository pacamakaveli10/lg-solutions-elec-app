"use client";

import { convertirDevisEnFacture } from "@/lib/actions";

// Bouton « Facturer » avec confirmation : le devis sera automatiquement
// considéré comme Accepté.
export default function BoutonFacturer({ id }: { id: number }) {
  return (
    <form
      action={convertirDevisEnFacture}
      className="mt-3"
      onSubmit={(e) => {
        if (
          !window.confirm(
            "Facturer ce devis ? Le devis sera automatiquement considéré comme Accepté.",
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
      >
        Facturer
      </button>
    </form>
  );
}
