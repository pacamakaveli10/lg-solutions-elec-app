import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_STATUT_PROJET } from "@/lib/statuts";
import { LIBELLES_STATUT_DEVIS, LIBELLES_STATUT_FACTURE } from "@/lib/statuts";
import { supprimerProjet } from "@/lib/actions";
import BoutonSupprimer from "@/app/bouton-supprimer";
import FormulaireSituation from "@/app/formulaire-situation";

export const dynamic = "force-dynamic";

export default async function ProjetDetail({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const projet = await prisma.projet.findUnique({
    where: { id },
    include: {
      client: true,
      devis: { orderBy: { createdAt: "desc" } },
      factures: {
        orderBy: { createdAt: "desc" },
        include: { client: true },
      },
      situations: {
        orderBy: { createdAt: "asc" },
        include: { facture: true },
      },
    },
  });
  if (!projet) notFound();

  const totalDevis = projet.devis.reduce(
    (somme, d) => somme + Number(d.totalTtc),
    0,
  );
  const totalFacture = projet.factures.reduce(
    (somme, f) => somme + Number(f.totalTtc),
    0,
  );
  const cumuleSituations = projet.situations.reduce(
    (somme, s) => somme + Number(s.facture.totalTtc),
    0,
  );
  const avancementPrecedentProjet =
    projet.situations.length > 0
      ? Math.max(...projet.situations.map((s) => Number(s.avancement)))
      : 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-marine-700">{projet.titre}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Client :{" "}
        <Link
          href={`/clients/${projet.clientId}`}
          className="font-medium text-marine-700 underline"
        >
          {projet.client.prenom ? `${projet.client.prenom} ` : ""}
          {projet.client.nom}
        </Link>{" "}
        · Statut : {LIBELLES_STATUT_PROJET[projet.statut] ?? projet.statut}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          href={`/projets/${projet.id}/modifier`}
          className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
        >
          Modifier le projet
        </Link>
      </div>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">Informations</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Description</dt>
            <dd className="font-medium text-marine-700">
              {projet.description ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Créé le</dt>
            <dd className="font-medium text-marine-700">
              {formatDate(projet.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Total des devis
            </dt>
            <dd className="font-medium text-marine-700">
              {formatEuros(totalDevis)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Total facturé
            </dt>
            <dd className="font-medium text-marine-700">
              {formatEuros(totalFacture)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">
          Devis liés ({projet.devis.length})
        </h2>
        {projet.devis.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucun devis rattaché à ce projet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {projet.devis.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2"
              >
                <Link
                  href={`/devis/${d.id}`}
                  className="font-medium text-marine-700 underline"
                >
                  {d.numero}
                </Link>
                <span className="text-slate-600">
                  {LIBELLES_STATUT_DEVIS[d.statut] ?? d.statut} ·{" "}
                  {formatEuros(d.totalTtc)} TTC
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">
          Factures liées ({projet.factures.length})
        </h2>
        {projet.factures.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucune facture rattachée à ce projet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {projet.factures.map((f) => (
              <li
                key={f.id}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2"
              >
                <Link
                  href={`/factures/${f.id}`}
                  className="font-medium text-marine-700 underline"
                >
                  {f.numero}
                </Link>
                <span className="text-slate-600">
                  {LIBELLES_STATUT_FACTURE[f.statut] ?? f.statut} ·{" "}
                  {formatEuros(f.totalTtc)} TTC
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-marine-700">
          Factures de situation ({projet.situations.length})
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Cumul facturé en situations : {formatEuros(cumuleSituations)}
        </p>
        {projet.situations.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {projet.situations.map((s, index) => (
              <li
                key={s.id}
                className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2"
              >
                <span className="text-slate-700">
                  Situation n° {index + 1} — avancement{" "}
                  {Number(s.avancement)} %
                </span>
                <span>
                  <Link
                    href={`/factures/${s.factureId}`}
                    className="font-medium text-marine-700 underline"
                  >
                    {s.facture.numero}
                  </Link>{" "}
                  · {formatEuros(s.facture.totalTtc)} TTC
                </span>
              </li>
            ))}
          </ul>
        )}
        <FormulaireSituation
          projetId={projet.id}
          avancementPrecedent={avancementPrecedentProjet}
          numeroSituation={projet.situations.length + 1}
        />
      </section>

      <BoutonSupprimer
        action={supprimerProjet}
        id={projet.id}
        libelle="Supprimer ce projet"
      />
    </div>
  );
}
