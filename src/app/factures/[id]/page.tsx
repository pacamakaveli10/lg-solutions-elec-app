import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatEuros, formatDate } from "@/lib/format";
import { LIBELLES_MOYEN_RELANCE } from "@/lib/statuts";
import { Badge, BoutonImprimer } from "@/app/ui";
import { getCoordonneesEntreprise } from "@/lib/entreprise";
import { calculerTotaux, type LigneSaisie } from "@/lib/lignes";
import {
  resteAPayerFacture,
  totalPaye,
  totalAvoirs,
  totalAcomptes,
} from "@/lib/soldes";
import {
  modifierStatutFacture,
  supprimerFacture,
  supprimerAcompte,
  supprimerAvoir,
  supprimerPaiement,
} from "@/lib/actions";
import BoutonSupprimer from "@/app/bouton-supprimer";
import FormulaireAcompte from "@/app/formulaire-acompte";
import FormulaireAvoir from "@/app/formulaire-avoir";
import FormulairePaiement from "@/app/formulaire-paiement";
import FormulaireRelance from "@/app/formulaire-relance";
import TableauLignes from "@/app/tableau-lignes";

export const dynamic = "force-dynamic";

// Statuts modifiables à la main : payée, partiellement payée et en
// retard sont calculés automatiquement depuis le solde.
const ACTIONS_STATUT: { statut: string; libelle: string }[] = [
  { statut: "ENVOYEE", libelle: "Marquer envoyée" },
  { statut: "ANNULEE", libelle: "Marquer annulée" },
];

export default async function FactureDetail({
  params,
}: {
  params: { id: string };
}) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const facture = await prisma.facture.findUnique({
    where: { id },
    include: {
      client: true,
      projet: true,
      devis: true,
      lignes: { orderBy: { ordre: "asc" } },
      paiements: { orderBy: { datePaiement: "desc" } },
      acomptes: { orderBy: { dateVersement: "desc" } },
      avoirs: { orderBy: { dateEmission: "desc" } },
      relances: { orderBy: { dateRelance: "desc" } },
    },
  });
  if (!facture) notFound();
  const coordonnees = await getCoordonneesEntreprise();

  // Totaux recalculés depuis les lignes quand il y en a ; sinon les
  // totaux forfaitaires enregistrés avant les lignes sont conservés.
  const totaux =
    facture.lignes.length > 0
      ? calculerTotaux(
          facture.lignes.map(
            (l): LigneSaisie => ({
              type: l.type,
              designation: l.designation,
              description: l.description,
              quantite: l.quantite === null ? null : Number(l.quantite),
              unite: l.unite,
              prixAchatHt:
                l.prixAchatHt === null ? null : Number(l.prixAchatHt),
              marge: l.marge === null ? null : Number(l.marge),
              prixVenteHt:
                l.prixVenteHt === null ? null : Number(l.prixVenteHt),
              remise: Number(l.remise),
              tauxTva: l.tauxTva,
              produitId: l.produitId,
            }),
          ),
        )
      : {
          totalHt: Number(facture.totalHt),
          totalTva: Number(facture.totalTva),
          totalTtc: Number(facture.totalTtc),
          htParTaux: { [facture.tauxTva]: Number(facture.totalHt) },
          tvaParTaux: { [facture.tauxTva]: Number(facture.totalTva) },
        };

  // Solde : les acomptes versés et les avoirs sont déduits du reste à payer.
  const solde = {
    totalTtc: totaux.totalTtc,
    paiements: facture.paiements,
    avoirs: facture.avoirs,
    acomptes: facture.acomptes,
  };
  const montantPaye = totalPaye(solde);
  const montantAvoirs = totalAvoirs(solde);
  const montantAcomptes = totalAcomptes(solde);
  const resteAPayer = resteAPayerFacture(solde);

  return (
    <div>
      <h1 className="text-2xl font-bold text-navy-700">{facture.numero}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Client :{" "}
        <Link
          href={`/clients/${facture.clientId}`}
          className="font-medium text-navy-700 underline"
        >
          {facture.client.prenom ? `${facture.client.prenom} ` : ""}
          {facture.client.nom}
        </Link>{" "}
        · <Badge statut={facture.statut} type="facture" />
        {facture.devis && (
          <>
            {" "}· Devis lié :{" "}
            <Link
              href={`/devis/${facture.devis.id}`}
              className="font-medium text-navy-700 underline"
            >
              {facture.devis.numero}
            </Link>
          </>
        )}
      </p>

      <div className="mt-3 flex flex-wrap gap-2 print-hidden">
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
            <dt className="text-xs font-medium text-slate-500">Émise le</dt>
            <dd className="font-medium text-navy-700">
              {formatDate(facture.dateEmission)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Échéance de paiement
            </dt>
            <dd className="font-medium text-navy-700">
              {facture.dateEcheance
                ? formatDate(facture.dateEcheance)
                : "À réception"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              Date de la prestation
            </dt>
            <dd className="font-medium text-navy-700">
              {formatDate(facture.datePrestation)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">
              N° de bon de commande
            </dt>
            <dd className="font-medium text-navy-700">
              {facture.numeroBonCommande ?? "—"}
            </dd>
          </div>
          {facture.projet && (
            <div>
              <dt className="text-xs font-medium text-slate-500">Chantier / projet</dt>
              <dd className="font-medium text-navy-700">
                {facture.projet.titre}
              </dd>
            </div>
          )}
        </dl>
        {facture.referenceStructuree && (
          <div className="mt-4 rounded bg-sun-50 p-3">
            <p className="text-xs font-medium text-slate-500">
              Référence de paiement structurée
            </p>
            <p className="font-mono text-base font-semibold text-navy-700">
              {facture.referenceStructuree}
            </p>
          </div>
        )}
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Lignes de la facture</h2>
        <div className="mt-3">
          <TableauLignes lignes={facture.lignes} />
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
        </dl>
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Solde</h2>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Total TTC</dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(totaux.totalTtc)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Payé</dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(montantPaye)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Avoirs émis</dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(montantAvoirs)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">Acomptes versés</dt>
            <dd className="font-medium text-navy-700">
              {formatEuros(montantAcomptes)}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-slate-700">Reste à payer</dt>
            <dd className="font-semibold text-navy-700">
              {formatEuros(resteAPayer)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Acomptes</h2>
        {facture.acomptes.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucun acompte versé sur cette facture.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {facture.acomptes.map((a) => (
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
        <FormulaireAcompte factureId={facture.id} plafond={resteAPayer} />
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Avoirs</h2>
        {facture.avoirs.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucun avoir émis sur cette facture.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {facture.avoirs.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2"
              >
                <span className="text-slate-700">
                  {a.numero} — {formatDate(a.dateEmission)}
                  {a.motif ? ` — ${a.motif}` : ""}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold text-navy-700">
                    −{formatEuros(a.montant)}
                  </span>
                  <form action={supprimerAvoir}>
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
        <FormulaireAvoir factureId={facture.id} plafond={resteAPayer} />
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Paiements</h2>
        {facture.paiements.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucun paiement enregistré pour cette facture.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {facture.paiements.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2"
              >
                <span className="text-slate-700">
                  {formatDate(p.datePaiement)}
                  {p.methode ? ` — mode de paiement : ${p.methode}` : ""}
                  {p.reference ? ` (${p.reference})` : ""}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold text-navy-700">
                    {formatEuros(p.montant)}
                  </span>
                  <form action={supprimerPaiement}>
                    <input type="hidden" name="id" value={p.id} />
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
        <FormulairePaiement factureId={facture.id} plafond={resteAPayer} />
      </section>

      <section className="mt-6 card p-6">
        <h2 className="font-semibold text-navy-700">Relances</h2>
        {facture.relances.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Aucune relance faite pour cette facture.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {facture.relances.map((r) => (
              <li
                key={r.id}
                className="border-b border-slate-100 pb-2 text-slate-700"
              >
                {formatDate(r.dateRelance)} —{" "}
                {LIBELLES_MOYEN_RELANCE[r.moyen] ?? r.moyen}
                {r.commentaire ? ` — ${r.commentaire}` : ""}
              </li>
            ))}
          </ul>
        )}
        <FormulaireRelance factureId={facture.id} />
      </section>

      <section className="mt-6 print-hidden">
        <h2 className="font-semibold text-navy-700">Statut</h2>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACTIONS_STATUT.filter(
            (action) => action.statut !== facture.statut,
          ).map((action) => (
            <form key={action.statut} action={modifierStatutFacture}>
              <input type="hidden" name="id" value={facture.id} />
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

      <section className="mt-6 print-hidden">
        <a
          href={`/factures/${facture.id}/ubl`}
          className="btn btn-primary"
        >
          Exporter UBL (Peppol)
        </a>
        <p className="mt-2 text-xs text-slate-500">
          Télécharge la facture au format UBL 2.1 (fichier XML Peppol).
          L&apos;envoi direct via Peppol n&apos;est pas encore disponible.
        </p>
      </section>

      <BoutonSupprimer
        action={supprimerFacture}
        id={facture.id}
        libelle="Supprimer cette facture"
      />
    </div>
  );
}
