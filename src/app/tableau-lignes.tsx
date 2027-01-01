import { formatEuros } from "@/lib/format";
import { LIBELLES_TYPE_LIGNE, ligneSansPrixEtQuantite } from "@/lib/lignes";

export type LigneAffichage = {
  id: number;
  type: string;
  designation: string;
  description: string | null;
  quantite: unknown;
  unite: string | null;
  prixVenteHt: unknown;
  remise: unknown;
  tauxTva: number;
  totalHt: unknown;
};

/** Tableau des lignes détaillées, partagé par le détail devis et facture. */
export default function TableauLignes({ lignes }: { lignes: LigneAffichage[] }) {
  if (lignes.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Aucune ligne détaillée — ce document a été créé avec un montant
        forfaitaire, avant les lignes détaillées.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs text-slate-500">
            <th className="py-2 pr-2 font-medium">Désignation</th>
            <th className="py-2 pr-2 font-medium">Qté</th>
            <th className="py-2 pr-2 font-medium">Unité</th>
            <th className="py-2 pr-2 font-medium">Prix U. HT</th>
            <th className="py-2 pr-2 font-medium">Remise</th>
            <th className="py-2 pr-2 font-medium">TVA</th>
            <th className="py-2 font-medium">Total HT</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((ligne) => {
            const sansPrix = ligneSansPrixEtQuantite(
              ligne.type as Parameters<typeof ligneSansPrixEtQuantite>[0],
            );
            if (sansPrix) {
              return (
                <tr key={ligne.id} className="border-b border-slate-100">
                  <td colSpan={7} className="py-2 pr-2">
                    <span className="font-semibold text-marine-700">
                      {ligne.type === "SECTION" ? "▸ " : ""}
                      {ligne.designation}
                    </span>
                    {ligne.description && (
                      <span className="block text-xs text-slate-500">
                        {ligne.description}
                      </span>
                    )}
                  </td>
                </tr>
              );
            }
            return (
              <tr key={ligne.id} className="border-b border-slate-100">
                <td className="py-2 pr-2">
                  <span className="font-medium text-slate-700">
                    {ligne.designation}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {LIBELLES_TYPE_LIGNE[ligne.type as keyof typeof LIBELLES_TYPE_LIGNE] ?? ligne.type}
                    {ligne.description ? ` — ${ligne.description}` : ""}
                  </span>
                </td>
                <td className="py-2 pr-2">{Number(ligne.quantite ?? 0)}</td>
                <td className="py-2 pr-2">{ligne.unite ?? "—"}</td>
                <td className="py-2 pr-2">{formatEuros(ligne.prixVenteHt)}</td>
                <td className="py-2 pr-2">{Number(ligne.remise ?? 0)} %</td>
                <td className="py-2 pr-2">{ligne.tauxTva} %</td>
                <td className="py-2 font-medium text-marine-700">
                  {formatEuros(ligne.totalHt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
