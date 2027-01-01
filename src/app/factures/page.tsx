export default function Factures() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marine-700">Factures</h1>
        <button
          type="button"
          disabled
          title="Disponible en phase 1b, une fois la base de données branchée"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white opacity-50"
        >
          + Nouvelle facture
        </button>
      </div>
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="font-medium text-slate-700">Aucune facture pour le moment</p>
        <p className="mt-1 text-sm text-slate-500">
          La liste sera branchée sur la base de données en phase 1b.
          TVA belge (6 % ou 21 %) et référence de paiement structurée prévues
          dans le schéma.
        </p>
      </div>
    </div>
  );
}
