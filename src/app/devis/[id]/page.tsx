import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { Badge, BoutonImprimer } from "@/app/ui";
import { getCoordonneesEntreprise } from "@/lib/entreprise";
import {
  calculerRentabilite,
  calculerTotaux,
  netAPayer,
  type LigneSaisie,
} from "@/lib/lignes";
import {
  modifierStatutDevis,
  supprimerDevis,
  supprimerAcompte,
} from "@/lib/actions";
import BoutonSupprimer from "@/app/bouton-supprimer";
import FormulaireAcompte from "@/app/formulaire-acompte";
import FormulaireSituation from "@/app/formulaire-situation";
import BoutonFacturer from "../bouton-facturer";
import TableauLignes from "@/app/tableau-lignes";

export const dynamic = "force-dynamic";

const ACTIONS_STATUT: { statut: string; libelle: string }[] = [
  { statut: "ENVOYE", libelle: "Marquer envoyé" },
  { statut: "ACCEPTE", libelle: "Marquer accepté" },
  { statut: "A_FACTURER", libelle: "Marquer à facturer" },
  { statut: "REFUSE", libelle: "Marquer refusé" },
  { statut: "EXPIRE", libelle: "Marquer expiré" },
];

const LIBELLES_DUREE: Record<string, string> = {
  HEURES: "heure(s)",
  JOURS: "jour(s)",
  SEMAINES: "semaine(s)",
  MOIS: "mois",
};

export default async function DevisDetail({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const devis = await prisma.devis.findUnique({
    where: { id },
    include: {
      client: true,
      projet: true,
      lignes: { orderBy: { ordre: "asc" } },
      factures: { orderBy: { createdAt: "desc" } },
      acomptes: { orderBy: { dateVersement: "desc" } },
      situations: {
        orderBy: { createdAt: "asc" },
        include: { facture: true },
      },
    },
  });
  if (!devis) notFound();
  const coordonnees = await getCoordonneesEntreprise();

  const lignesSaisies: LigneSaisie[] = devis.lignes.map((l) => ({
    type: l.type,
    designation: l.designation,
    description: l.description,
    quantite: l.quantite === null ? null : Number(l.quantite),
    unite: l.unite,
    prixAchatHt: l.prixAchatHt === null ? null : Number(l.prixAchatHt),
    marge: l.marge === null ? null : Number(l.marge),
    prixVenteHt: l.prixVenteHt === null ? null : Number(l.prixVenteHt),
    remise: Number(l.remise),
    tauxTva: l.tauxTva,
    produitId: l.produitId,
  }));
  // Totaux recalculés depuis les lignes quand il y en a ; sinon les
  // totaux forfaitaires enregistrés avant les lignes sont conservés.
  const totaux = devis.lignes.length > 0
    ? calculerTotaux(lignesSaisies)
    : {
        totalHt: Number(devis.totalHt),
        totalTva: Number(devis.totalTva),
        totalTtc: Number(devis.totalTtc),
        htParTaux: { [devis.tauxTva]: Number(devis.totalHt) },
        tvaParTaux: { [devis.tauxTva]: Number(devis.totalTva) },
      };
  const net = netAPayer(
    totaux.totalTtc,
    devis.acompte === null ? null : Number(devis.acompte),
  );
  // Acomptes versés (effectifs) : le champ devis.acompte reste le montant convenu.
  const totalVerse = devis.acomptes.reduce(
    (somme, a) => somme + Number(a.montant),
    0,
  );
  const resteAcompte = Math.max(
    0,
    Math.round(
      ((devis.acompte === null ? totaux.totalTtc : Number(devis.acompte)) -
        totalVerse) *
        100,
    ) / 100,
  );
  // Factures de situation : cumul facturé et reste à facturer.
  const cumuleSituations = devis.situations.reduce(
    (somme, s) => somme + Number(s.facture.totalTtc),
    0,
  );
  const resteAFacturer = Math.max(
    0,
    Math.round((totaux.totalTtc - cumuleSituations) * 100) / 100,
  );
  const avancementPrecedent =
    devis.situations.length > 0
      ? Math.max(...devis.situations.map((s) => Number(s.avancement)))
      : 0;
  const rentabilite =
    devis.lignes.length > 0 ? calculerRentabilite(lignesSaisies) : null;
  const peutFacturer = ["ENVOYE", "ACCEPTE", "A_FACTURER"].includes(
    devis.statut,
  );
  const joursRestants = devis.dateValidite
    ? Math.ceil(
        (new Date(devis.dateValidite).getTime() - Date.now()) /
          (24 * 60 * 60 * 1000),
      )
    : null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-700">{devis.numero}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Client :{" "}
        <Link
          href={`/clients/${devis.clientId}`}
          className="font-medium text-navy-700 underline"
        >
          {devis.client.prenom ? `${devis.client.prenom} ` : ""}
          {devis.client.nom}
        </Link>{" "}
        · <Badge statut={devis.statut} type="devis" />
        {joursRestants !== null && devis.statut === "ENVOYE" && (
          <> · {joursRestants >= 0 ? `${joursRestants} jour(s) restant(s)` : "validité dépassée"}</>
        )}
      </p>

      <div className="mt-3 flex flex-wrap gap-2 print-hidden">
        <Link
          href={`/devis/${devis.id}/modifier`}
          className="btn btn-primary"
        >
          Modifier le devis
        </Link>
        <BoutonImprimer />
      </div>

      {/* En-tête imprimé (masqué à l'écran) : coordonnées de l'entreprise. */}
      <div className="hidden print:block">
        {coordonnees.entreprise_nom && (
          <p className="text-lg font-bold text-navy-700">
            {coordonnees.entreprise_nom}
          </p>
        )}
        <p className="text-sm text-slate-600">
          {
            [
              coordonnees.entreprise_adresse,
              [coordonnees.entreprise_code_postal, coordonnees.entreprise_ville]
                .filter(Boolean)
                .join(" "),
              coordonnees.entreprise_telephone,
              coordonnees.entreprise_email,
            ]
              .filter(Boolean)
              .join(" — ")
          }
        </p>
        {coordonnees.entreprise_tva && (
          <p className="text-sm text-slate-600">
            TVA : {coordonnees.entreprise_tva}
          </p>
        )}
        {coordonnees.entreprise_iban && (
          <p className="text-sm text-slate-600">
            IBAN : {coordonnees.entreprise_iban}
          </p>
        )}
      </div>

      <section className="mt-6 card p-6">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Chantier / projet
            </dt>
            <dd className="font-medium text-navy-700">
              {devis.intituleChantier ?? devis.projet?.titre ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Adresse des travaux
            </dt>
            <dd className="font-medium text-navy-700">
              {devis.adresseTravaux ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Émis le</dt>
            <dd className="font-medium text-navy-700">
              {formatDate(devis.dateEmission)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Valable jusqu&apos;au
            </dt>
            <dd className="font-medium text-navy-700">
              {formatDate(devis.dateValidite)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Visite préalable
            </dt>
            <dd className="font-medium text-navy-700">
              {devis.visitePrealable ? "Oui" : "Non"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Début des travaux
            </dt>
            <dd className="font-medium text-navy-700">
              {formatDate(devis.debutTravaux)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Durée estimée
            </dt>
            <dd className="font-medium text-navy-700">
              {devis.dureeEstimee
                ? `${devis.dureeEstimee} ${LIBELLES_DUREE[devis.dureeUnite ?? ""] ?? devis.dureeUnite ?? ""}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Acompte</dt>
            <dd className="font-medium text-navy-700">
              {devis.acompte === null
                ? "Aucun acompte"
                : formatEuros(devis.acompte)}
            </dd>
          </div>
          {devis.nomInterne && (
            <div>
              <dt className="text-xs font-medium text-slate-500">
                Nom interne
              </dt>
              <dd className="font-medium text-navy-700">{devis.nomInterne}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Signature électronique
            </dt>
            <dd className="font-medium text-navy-700">
              {devis.signatureElectronique ? "Activée" : "Non activée"}
            </dd>
          </div>
        </dl>
        {devis.notesBasPage && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs font-medium text-slate-500">
              Notes de bas de page
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
              {devis.notesBasPage}
            </p>
          </div>
        )}
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Lignes du devis</h2>
        <div className="mt-3">
          <TableauLignes lignes={devis.lignes} />
        </div>
        <dl className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-sm">
          {Object.entries(totaux.htParTaux).map(([taux, ht]) => (
            <div key={taux} className="flex justify-between gap-2">
              <dt className="text-slate-600">
                Total HT (TVA {taux} %) — TVA{" "}
                {formatEuros(totaux.tvaParTaux[Number(taux)] ?? 0)}
              </dt>
              <dd className="font-medium text-navy-700">{formatEuros(ht)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Total HT</dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(totaux.totalHt)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">TVA</dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(totaux.totalTva)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-slate-700">Total TTC</dt>
            <dd className="font-semibold text-navy-700">
              {formatEuros(totaux.totalTtc)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-slate-700">Net à payer</dt>
            <dd className="font-semibold text-navy-700">{formatEuros(net)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Acomptes</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Acompte convenu
            </dt>
            <dd className="font-semibold text-navy-700">
              {devis.acompte === null
                ? "Aucun acompte convenu"
                : formatEuros(devis.acompte)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Acompte versé
            </dt>
            <dd className="font-semibold text-navy-700">
              {formatEuros(totalVerse)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Reste</dt>
            <dd className="font-semibold text-navy-700">
              {formatEuros(resteAcompte)}
            </dd>
          </div>
        </dl>
        {devis.acomptes.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {devis.acomptes.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2"
              >
                <span className="text-slate-700">
                  {formatDate(a.dateVersement)}
                  {a.methode ? ` — ${a.methode}` : ""}
                  {a.reference ? ` (${a.reference})` : ""}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold text-navy-700">
                    {formatEuros(a.montant)}
                  </span>
                  <form action={supprimerAcompte}>
                    <input type="hidden" name="id" value={a.id} />
                    <button
                      type="submit"
                      className="text-xs font-medium text-red-700 underline hover:text-red-900"
                    >
                      Supprimer
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
        <FormulaireAcompte
          devisId={devis.id}
          plafond={Math.max(0, totaux.totalTtc - totalVerse)}
        />
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">
          Factures de situation ({devis.situations.length})
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Cumul facturé en situations
            </dt>
            <dd className="font-semibold text-navy-700">
              {formatEuros(cumuleSituations)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Reste à facturer
            </dt>
            <dd className="font-semibold text-navy-700">
              {formatEuros(resteAFacturer)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Avancement facturé
            </dt>
            <dd className="font-semibold text-navy-700">
              {avancementPrecedent} %
            </dd>
          </div>
        </dl>
        {devis.situations.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {devis.situations.map((s, index) => (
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
          devisId={devis.id}
          projetId={devis.projetId ?? undefined}
          avancementPrecedent={avancementPrecedent}
          totalHtDevis={totaux.totalHt}
          tauxTvaDevis={devis.tauxTva}
          numeroSituation={devis.situations.length + 1}
        />
      </section>

      {rentabilite && (
        <section className="mt-6 card p-6">
          <h2 className="font-semibold text-navy-700">
            Rentabilité prévue
          </h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">Déboursé total</dt>
              <dd className="font-semibold text-navy-700">
                {formatEuros(rentabilite.debourseTotal)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Marge</dt>
              <dd className="font-semibold text-navy-700">
                {formatEuros(rentabilite.marge)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Marge nette</dt>
              <dd className="font-semibold text-navy-700">
                {formatEuros(rentabilite.margeNette)}
              </dd>
            </div>
          </dl>
          <table className="table mt-4">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-2 font-medium">Catégorie</th>
                <th className="py-2 pr-2 font-medium">Déboursé</th>
                <th className="py-2 pr-2 font-medium">Total HT</th>
                <th className="py-2 font-medium">Marge</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["FOURNITURE", "Fourniture"],
                  ["MAIN_OEUVRE", "Main-d'œuvre"],
                  ["SOUS_TRAITANCE", "Sous-traitance"],
                ] as const
              ).map(([cle, libelle]) => (
                <tr key={cle} className="border-b border-slate-100">
                  <td className="py-2 pr-2">{libelle}</td>
                  <td className="py-2 pr-2">
                    {formatEuros(rentabilite.parCategorie[cle].debourse)}
                  </td>
                  <td className="py-2 pr-2">
                    {formatEuros(rentabilite.parCategorie[cle].totalHt)}
                  </td>
                  <td className="py-2 font-medium text-navy-700">
                    {formatEuros(rentabilite.parCategorie[cle].marge)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {devis.factures.length > 0 && (
        <section className="mt-6 card p-6">
          <h2 className="font-semibold text-navy-700">Factures liées</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {devis.factures.map((f) => (
              <li key={f.id}>
                <Link
                  href={`/factures/${f.id}`}
                  className="font-medium text-navy-700 underline"
                >
                  {f.numero}
                </Link>{" "}
                — {formatEuros(f.totalTtc)} TTC
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6 print-hidden">
        <h2 className="font-semibold text-navy-700">Statut</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACTIONS_STATUT.filter(
            (action) => action.statut !== devis.statut,
          ).map((action) => (
            <form key={action.statut} action={modifierStatutDevis}>
              <input type="hidden" name="id" value={devis.id} />
              <input type="hidden" name="statut" value={action.statut} />
              <button
                type="submit"
                className="btn btn-secondary"
              >
                {action.libelle}
              </button>
            </form>
          ))}
        </div>
      </section>

      {peutFacturer && (
        <section className="mt-6 card card-accent p-4 print-hidden">
          <h2 className="font-semibold text-navy-700">Facturer le devis</h2>
          <p className="mt-1 text-sm text-slate-600">
            La facture reprend les lignes et les montants du devis et reçoit
            automatiquement sa référence de paiement structurée. Le devis
            sera automatiquement considéré comme Accepté.
          </p>
          <BoutonFacturer id={devis.id} />
        </section>
      )}

      <BoutonSupprimer
        action={supprimerDevis}
        id={devis.id}
        libelle="Supprimer ce devis"
      />
    </div>
  );
}
