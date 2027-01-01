"use client";

import { useState } from "react";
import { useFormState } from "react-dom";
import { creerFacture, type EtatFormulaire } from "@/lib/actions";
import type { ClientChoix, ProjetChoix } from "@/app/devis/formulaire-devis";
import EditeurLignes, { type ProduitChoix } from "@/app/devis/editeur-lignes";

export type DevisChoix = {
  id: number;
  numero: string;
};

function dateISO(plusJours = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + plusJours);
  return d.toISOString().slice(0, 10);
}

const champ =
  "mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 focus:border-soleil focus:outline-none";
const etiquette = "text-sm font-medium text-slate-700";

export default function FormulaireFacture({
  clients,
  projets,
  produits,
  devis,
}: {
  clients: ClientChoix[];
  projets: ProjetChoix[];
  produits: ProduitChoix[];
  devis: DevisChoix[];
}) {
  const [etat, formAction] = useFormState<EtatFormulaire, FormData>(
    creerFacture,
    {},
  );
  const [tauxTva, setTauxTva] = useState(21);
  const [aReception, setAReception] = useState(true);

  return (
    <form action={formAction} className="space-y-6">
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
            <span className={etiquette}>Devis lié (facultatif)</span>
            <select name="devisId" defaultValue="" className={champ}>
              <option value="">Aucun devis lié</option>
              {devis.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.numero}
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
            <span className={etiquette}>N° de bon de commande</span>
            <input
              type="text"
              name="numeroBonCommande"
              placeholder="Référence du client, si fournie"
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
            <span className={etiquette}>Date de la prestation</span>
            <input type="date" name="datePrestation" className={champ} />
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
          <div className="block">
            <span className={etiquette}>Date d&apos;échéance</span>
            <label className="mt-1 flex items-center gap-2">
              <input
                type="checkbox"
                name="echeanceAReception"
                value="oui"
                checked={aReception}
                onChange={(e) => setAReception(e.target.checked)}
                className="h-4 w-4"
              />
              <span className="text-sm text-slate-700">À réception</span>
            </label>
            {!aReception && (
              <input
                type="date"
                name="dateEcheance"
                className={`${champ} mt-2`}
              />
            )}
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-base font-semibold text-marine-700">
          Lignes de la facture
        </h2>
        <div className="mt-3">
          <EditeurLignes
            produits={produits}
            tauxTvaDefaut={tauxTva}
            acompte={0}
          />
        </div>
      </section>

      {etat.erreur && (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
          {etat.erreur}
        </p>
      )}

      <button
        type="submit"
        className="rounded bg-marine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-marine-600"
      >
        Créer la facture
      </button>
      <p className="text-xs text-slate-500">
        La TVA, le total TTC et la référence de paiement structurée sont
        calculés automatiquement à partir des lignes.
      </p>
    </form>
  );
}
