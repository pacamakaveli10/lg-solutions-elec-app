import Link from "next/link";

const cartes = [
  {
    href: "/clients",
    titre: "Clients",
    valeur: "—",
    texte: "La liste sera branchée sur la base de données en phase 1b.",
  },
  {
    href: "/devis",
    titre: "Devis",
    valeur: "—",
    texte: "Création et conversion en facture : phase 1b.",
  },
  {
    href: "/factures",
    titre: "Factures",
    valeur: "—",
    texte: "Suivi des paiements et relances : phase 2.",
  },
  {
    href: "/clients",
    titre: "Projets",
    valeur: "—",
    texte: "Projets et chantiers : phase 2.",
  },
];

export default function Accueil() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">Tableau de bord</h1>
      <p className="mt-1 text-sm text-slate-600">
        Bienvenue dans votre application de gestion. Le socle est en place :
        la base de données et les écrans de gestion arrivent en phase 1b.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cartes.map((carte) => (
          <Link
            key={carte.titre}
            href={carte.href}
            className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-soleil"
          >
            <p className="text-sm font-medium text-slate-500">
              {carte.titre}
            </p>
            <p className="mt-1 text-3xl font-bold text-marine-700">
              {carte.valeur}
            </p>
            <p className="mt-2 text-xs text-slate-500">{carte.texte}</p>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-lg border border-soleil-200 bg-soleil-50 p-4">
        <h2 className="font-semibold text-marine-700">
          Prochaine étape — phase 1b
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Créer la base de données Postgres (Supabase ou Neon).</li>
          <li>Définir les variables d&apos;environnement : DATABASE_URL,
            PIN_HASH, SESSION_SECRET.</li>
          <li>Brancher les listes clients, devis et factures sur la base.</li>
          <li>Finaliser l&apos;authentification par code PIN (création et
            changement du code).</li>
        </ul>
      </section>
    </div>
  );
}
