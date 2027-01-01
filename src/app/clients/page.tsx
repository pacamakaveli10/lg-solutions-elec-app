export default function Clients() {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-marine-700">Clients</h1>
        <button
          type="button"
          disabled
          title="Disponible en phase 1b, une fois la base de données branchée"
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white opacity-50"
        >
          + Nouveau client
        </button>
      </div>
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="font-medium text-slate-700">Aucun client pour le moment</p>
        <p className="mt-1 text-sm text-slate-500">
          La liste sera branchée sur la base de données en phase 1b.
          Aucune donnée de démonstration n&apos;est affichée.
        </p>
      </div>
    </div>
  );
}
