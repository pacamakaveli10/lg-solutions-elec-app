"use client";

import { useRef, useState, type FormEvent } from "react";
import { useFormState } from "react-dom";
import {
  creerDevis,
  modifierDevis,
  type EtatFormulaire,
} from "@/lib/actions";
import { calculerTotaux, type LigneSaisie } from "@/lib/lignes";
import { LIBELLES_STATUT_DEVIS } from "@/lib/statuts";
import { formatEuros } from "@/lib/format";
import EditeurLignes, { type ProduitChoix } from "./editeur-lignes";

export type ClientChoix = {
  id: number;
  nom: string;
  prenom: string | null;
};

export type ProjetChoix = {
  id: number;
  titre: string;
};

/** Devis existant à modifier (dates au format yyyy-mm-dd). */
export type DevisExistant = {
  id: number;
  numero: string;
  statut: string;
  clientId: number;
  projetId: number | null;
  tauxTva: number;
  adresseTravaux: string | null;
  intituleChantier: string | null;
  dateEmission: string;
  dateValidite: string | null;
  visitePrealable: boolean;
  debutTravaux: string | null;
  dureeEstimee: number | null;
  dureeUnite: string | null;
  acompte: number | null;
  nomInterne: string | null;
  notesBasPage: string | null;
  signatureElectronique: boolean;
  totalTtc: number;
  lignes: LigneSaisie[];
};

/** Statuts pour lesquels le client a déjà reçu le devis. */
const STATUTS_DEJA_ENVOYES = ["ENVOYE", "ACCEPTE", "A_FACTURER", "FACTURE"];

function dateISO(plusJours = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + plusJours);
  return d.toISOString().slice(0, 10);
}

const champ =
  "mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 focus:border-soleil focus:outline-none";
const etiquette = "text-sm font-medium text-slate-700";

export default function FormulaireDevis({
  clients,
  projets,
  produits,
  devis,
}: {
  clients: ClientChoix[];
  projets: ProjetChoix[];
  produits: ProduitChoix[];
  /** Présent en modification, absent en création. */
  devis?: DevisExistant;
}) {
  const modification = devis !== undefined;
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    modification ? modifierDevis : creerDevis,
    {},
  );
  const [tauxTva, setTauxTva] = useState(devis?.tauxTva ?? 21);
  const [avecAcompte, setAvecAcompte] = useState(
    (devis?.acompte ?? null) !== null,
  );
  const [acompte, setAcompte] = useState(devis?.acompte ?? 0);
  const [debutTravaux, setDebutTravaux] = useState(devis?.debutTravaux ?? "");

  // Confirmation avant d'enregistrer une modification : le formulaire
  // n'est envoyé au serveur qu'après confirmation. La création d'un
  // nouveau devis n'a pas besoin de cette confirmation.
  const formRef = useRef<HTMLFormElement>(null);
  const confirmeRef = useRef(false);
  const submitterRef = useRef<HTMLButtonElement | null>(null);
  const [confirmation, setConfirmation] = useState<{
    totalTtc: number;
  } | null>(null);

  function gererSoumission(e: FormEvent<HTMLFormElement>) {
    if (!modification) return;
    if (confirmeRef.current) {
      // Confirmation déjà donnée : on laisse le formulaire partir et on
      // consomme le drapeau pour que le prochain envoi redemande.
      confirmeRef.current = false;
      return;
    }
    // Nouveau total TTC recalculé depuis les lignes, affiché dans la
    // confirmation. Si les lignes sont illisibles, on laisse le
    // formulaire partir : le serveur répondra avec son erreur.
    let lignes: LigneSaisie[];
    try {
      const parsed: unknown = JSON.parse(
        String(new FormData(e.currentTarget).get("lignes") ?? "[]"),
      );
      if (!Array.isArray(parsed)) return;
      lignes = parsed as LigneSaisie[];
    } catch {
      return;
    }
    e.preventDefault();
    submitterRef.current =
      (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    setConfirmation({ totalTtc: calculerTotaux(lignes).totalTtc });
  }

  function confirmerModification() {
    confirmeRef.current = true;
    setConfirmation(null);
    formRef.current?.requestSubmit(submitterRef.current ?? undefined);
  }

  return (
    <form ref={formRef} action={formAction} onSubmit={gererSoumission} className="space-y-6">
      {modification && devis && (
        <input type="hidden" name="id" value={devis.id} />
      )}
      {/* En-tête façon Costructor */}
      <section>
        <h2 className="text-base font-semibold text-marine-700">En-tête</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={etiquette}>Client *</span>
            <select
              name="clientId"
              required
              defaultValue={devis?.clientId ?? ""}
              className={champ}
            >
              <option value="" disabled>
                Choisissez un client
              </option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.prenom ? `${client.prenom} ` : ""}
                  {client.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={etiquette}>Associer à un chantier (projet)</span>
            <select
              name="projetId"
              defaultValue={devis?.projetId ?? ""}
              className={champ}
            >
              <option value="">Aucun projet</option>
              {projets.map((projet) => (
                <option key={projet.id} value={projet.id}>
                  {projet.titre}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={etiquette}>Adresse des travaux</span>
            <input
              type="text"
              name="adresseTravaux"
              placeholder="Adresse du chantier"
              defaultValue={devis?.adresseTravaux ?? ""}
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Intitulé du chantier (facultatif)</span>
            <input
              type="text"
              name="intituleChantier"
              placeholder="Ex. Rénovation tableau électrique"
              defaultValue={devis?.intituleChantier ?? ""}
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Date d&apos;émission</span>
            <input
              type="date"
              name="dateEmission"
              defaultValue={devis?.dateEmission ?? dateISO(0)}
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>
              Valable jusqu&apos;au (7 jours par défaut)
            </span>
            <input
              type="date"
              name="dateValidite"
              defaultValue={devis?.dateValidite ?? dateISO(7)}
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Nom interne (facultatif)</span>
            <input
              type="text"
              name="nomInterne"
              placeholder="Nom visible uniquement en interne"
              defaultValue={devis?.nomInterne ?? ""}
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Taux de TVA par défaut des lignes *</span>
            <select
              name="tauxTva"
              value={tauxTva}
              onChange={(e) => setTauxTva(Number(e.target.value))}
              className={champ}
            >
              <option value="21">21 % (standard)</option>
              <option value="6">6 % (rénovation)</option>
            </select>
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="visitePrealable"
              value="oui"
              defaultChecked={devis?.visitePrealable ?? false}
              className="h-4 w-4"
            />
            <span className={etiquette}>Visite préalable</span>
          </label>
          <label className="block">
            <span className={etiquette}>Début des travaux</span>
            <input
              type="date"
              name="debutTravaux"
              value={debutTravaux}
              onChange={(e) => setDebutTravaux(e.target.value)}
              className={champ}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={etiquette}>Durée estimée</span>
              <input
                type="number"
                name="dureeEstimee"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder="Ex. 3"
                defaultValue={devis?.dureeEstimee ?? ""}
                className={champ}
              />
            </label>
            <label className="block">
              <span className={etiquette}>Unité</span>
              <select
                name="dureeUnite"
                defaultValue={devis?.dureeUnite ?? ""}
                className={champ}
              >
                <option value="">—</option>
                <option value="HEURES">Heures</option>
                <option value="JOURS">Jours</option>
                <option value="SEMAINES">Semaines</option>
                <option value="MOIS">Mois</option>
              </select>
            </label>
          </div>
          <div className="block">
            <span className={etiquette}>Acompte</span>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-sm text-slate-600">
                {avecAcompte ? "Acompte :" : "Aucun acompte"}
              </span>
              <button
                type="button"
                onClick={() => setAvecAcompte((v) => !v)}
                className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-marine-700 hover:border-soleil"
              >
                {avecAcompte ? "Retirer" : "+ Ajouter"}
              </button>
              {avecAcompte && (
                <input
                  type="number"
                  name="acompte"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={acompte || ""}
                  onChange={(e) =>
                    setAcompte(Number(e.target.value.replace(",", ".")) || 0)
                  }
                  placeholder="0,00"
                  className="w-32 rounded border border-slate-300 px-2 py-1 focus:border-soleil focus:outline-none"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Lignes détaillées */}
      <section>
        <h2 className="text-base font-semibold text-marine-700">
          Lignes du devis
        </h2>
        <div className="mt-3">
          <EditeurLignes
            produits={produits}
            tauxTvaDefaut={tauxTva}
            acompte={avecAcompte ? acompte : 0}
            lignesInitiales={devis?.lignes}
          />
        </div>
      </section>

      {/* Bas de page et finalisation */}
      <section className="space-y-4">
        <label className="block">
          <span className={etiquette}>Notes de bas de page</span>
          <textarea
            name="notesBasPage"
            rows={3}
            placeholder="Conditions, mentions légales, précisions…"
            defaultValue={devis?.notesBasPage ?? ""}
            className={champ}
          />
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="signatureElectronique"
            value="oui"
            defaultChecked={devis?.signatureElectronique ?? false}
            className="h-4 w-4"
          />
          <span className={etiquette}>Activer la signature électronique</span>
        </label>
        <p className="text-xs text-slate-500">
          La signature électronique sera proposée au client à l&apos;envoi du
          devis (à mettre en place ultérieurement).
        </p>

        {!debutTravaux && (
          <p
            role="note"
            className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
          >
            Recommandation : indiquez le début des travaux avant de finaliser
            le devis.
          </p>
        )}

        {etat.erreur && (
          <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {etat.erreur}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            name="finalisation"
            value="brouillon"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-marine-700 hover:border-soleil"
          >
            {modification
              ? "Enregistrer les modifications"
              : "Enregistrer en brouillon"}
          </button>
          {(!modification || devis?.statut === "BROUILLON") && (
            <button
              type="submit"
              name="finalisation"
              value="finaliser"
              className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
            >
              Finaliser le devis
            </button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          {modification
            ? "La modification sera confirmée avant l'enregistrement. Finaliser le devis passe un devis brouillon en envoyé ; sinon le statut actuel est conservé. Les totaux sont calculés automatiquement à partir des lignes."
            : "Finaliser le devis l'enregistre comme envoyé. Les totaux sont calculés automatiquement à partir des lignes."}
        </p>

        {confirmation !== null && devis && (
          <div
            role="alertdialog"
            aria-label="Confirmer la modification du devis"
            className="rounded-lg border border-amber-300 bg-amber-50 p-4"
          >
            <h3 className="font-semibold text-amber-900">
              Confirmer la modification du devis {devis.numero} ?
            </h3>
            <dl className="mt-2 space-y-1 text-sm text-amber-900">
              <div className="flex justify-between gap-2">
                <dt>Statut actuel</dt>
                <dd className="font-medium">
                  {LIBELLES_STATUT_DEVIS[devis.statut] ?? devis.statut}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Total TTC actuel</dt>
                <dd className="font-medium">
                  {formatEuros(devis.totalTtc)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Nouveau total TTC</dt>
                <dd className="font-semibold">
                  {formatEuros(confirmation.totalTtc)}
                </dd>
              </div>
            </dl>
            {STATUTS_DEJA_ENVOYES.includes(devis.statut) && (
              <p className="mt-2 text-sm font-medium text-amber-900">
                Attention : ce devis a déjà été envoyé au client. Vérifiez
                bien les modifications avant de confirmer.
              </p>
            )}
            {devis.statut === "FACTURE" && (
              <p className="mt-1 text-sm text-amber-900">
                La facture déjà créée à partir de ce devis ne sera pas
                modifiée.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={confirmerModification}
                className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
              >
                Confirmer la modification
              </button>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-marine-700 hover:border-soleil"
              >
                Annuler
              </button>
            </div>
            <p className="mt-2 text-xs text-amber-800">
              Annuler laisse le devis inchangé.
            </p>
          </div>
        )}
      </section>
    </form>
  );
}
