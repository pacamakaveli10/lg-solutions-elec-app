import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { Badge } from "@/app/ui";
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
      <h1 className="text-2xl font-bold text-navy-700">{projet.titre}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Client :{" "}
        <Link
          href={`/clients/${projet.clientId}`}
          className="font-medium text-navy-700 underline"
        >
          {projet.client.prenom ? `${projet.client.prenom} ` : ""}
          {projet.client.nom}
        </Link>{" "}
        · <Badge statut={projet.statut} type="projet" />
      </p>

      <div className="mt-3 flex flex-wrap gap-2 print-hidden">
        <Link
          href={`/projets/${projet.id}/modifier`}
          className="btn btn-primary"
        >
          Modifier le projet
        </Link>
      </div>

      <div className="card mt-6 p-4">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-medium text-slate-600">
            Avancement facturé en situations
          </span>
          <span className="font-semibold text-navy-700">
            {avancementPrecedentProjet} %
          </span>
        </div>
        <div className="progress mt-2">
          <div
            className="progress-bar"
            style={{ width: `${avancementPrecedentProjet} %` }}
          />
        </div>
      </div>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Informations</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Description</dt>
            <dd className="font-medium text-navy-700">
              {projet.description ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Créé le</dt>
            <dd className="font-medium text-navy-700">
              {formatDate(projet.createdAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Total des devis
            </dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(totalDevis)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Total facturé
            </dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(totalFacture)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">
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
                  className="font-medium text-navy-700 underline"
                >
                  {d.numero}
                </Link>
                <span className="flex items-center gap-2 text-slate-600">
                  <Badge statut={d.statut} type="devis" />
                  {formatEuros(d.totalTtc)} TTC
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">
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
                  className="font-medium text-navy-700 underline"
                >
                  {f.numero}
                </Link>
                <span className="flex items-center gap-2 text-slate-600">
                  <Badge statut={f.statut} type="facture" />
                  {formatEuros(f.totalTtc)} TTC
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">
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
                    className="font-medium text-navy-700 underline"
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
