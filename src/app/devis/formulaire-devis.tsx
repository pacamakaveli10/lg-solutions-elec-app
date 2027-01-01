"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { creerDevis, type EtatFormulaire } from "@/lib/actions";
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
}: {
  clients: ClientChoix[];
  projets: ProjetChoix[];
  produits: ProduitChoix[];
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    creerDevis,
    {},
  );
  const [tauxTva, setTauxTva] = useState(21);
  const [avecAcompte, setAvecAcompte] = useState(false);
  const [acompte, setAcompte] = useState(0);
  const [debutTravaux, setDebutTravaux] = useState("");

  return (
    <form action={formAction} className="space-y-6">
      {/* En-tête façon Costructor */}
      <section>
        <h2 className="text-base font-semibold text-marine-700">En-tête</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={etiquette}>Client *</span>
            <select
              name="clientId"
              required
              defaultValue=""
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
            <select name="projetId" defaultValue="" className={champ}>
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
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Intitulé du chantier (facultatif)</span>
            <input
              type="text"
              name="intituleChantier"
              placeholder="Ex. Rénovation tableau électrique"
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Date d&apos;émission</span>
            <input
              type="date"
              name="dateEmission"
              defaultValue={dateISO(0)}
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
              defaultValue={dateISO(7)}
              className={champ}
            />
          </label>
          <label className="block">
            <span className={etiquette}>Nom interne (facultatif)</span>
            <input
              type="text"
              name="nomInterne"
              placeholder="Nom visible uniquement en interne"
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
                className={champ}
              />
            </label>
            <label className="block">
              <span className={etiquette}>Unité</span>
              <select name="dureeUnite" defaultValue="" className={champ}>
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
            className={champ}
          />
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="signatureElectronique"
            value="oui"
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
            Enregistrer en brouillon
          </button>
          <button
            type="submit"
            name="finalisation"
            value="finaliser"
            className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
          >
            Finaliser le devis
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Finaliser le devis l&apos;enregistre comme envoyé. Les totaux sont
          calculés automatiquement à partir des lignes.
        </p>
      </section>
    </form>
  );
}
