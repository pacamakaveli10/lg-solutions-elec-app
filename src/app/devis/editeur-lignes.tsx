"use client";

import { useId, useMemo, useState } from "react";
import {
  TYPES_LIGNE,
  calculerTotaux,
  ligneSansPrixEtQuantite,
  netAPayer,
  prixVenteLigne,
  totalLigne,
  type LigneSaisie,
  type TypeLigne,
} from "@/lib/lignes";
import { formatEuros } from "@/lib/format";

export type ProduitChoix = {
  id: number;
  nom: string;
  reference: string | null;
  prixHt: number;
  tauxTva: number;
  unite: string;
};

type LigneEtat = LigneSaisie & { uid: string };

const UNITES = ["pièce", "heure", "jour", "m²", "m", "forfait", "lot"];

let compteurUid = 0;
function nouvelUid(): string {
  compteurUid += 1;
  return `ligne-${Date.now()}-${compteurUid}`;
}

function nouvelleLigne(type: TypeLigne, tauxTvaDefaut: number): LigneEtat {
  const sansPrix = ligneSansPrixEtQuantite(type);
  return {
    uid: nouvelUid(),
    type,
    designation: "",
    description: null,
    quantite: sansPrix ? null : 1,
    unite: sansPrix ? null : "pièce",
    prixAchatHt: null,
    marge: null,
    prixVenteHt: sansPrix ? null : 0,
    remise: 0,
    tauxTva: tauxTvaDefaut,
    produitId: null,
  };
}

function nombreSaisi(valeur: string): number | null {
  const n = Number(valeur.replace(",", "."));
  return valeur.trim() === "" || !Number.isFinite(n) ? null : n;
}

/**
 * Éditeur de lignes façon Costructor : type de ligne, désignation en texte
 * libre ou choisie dans le catalogue, quantités, prix d'achat, marge,
 * prix de vente, remise et TVA par ligne. Les totaux sont calculés en
 * direct et envoyés au serveur dans le champ caché « lignes » (JSON).
 */
export default function EditeurLignes({
  produits,
  tauxTvaDefaut,
  acompte,
  lignesInitiales,
}: {
  produits: ProduitChoix[];
  tauxTvaDefaut: number;
  acompte: number;
  /** Lignes d'un devis existant (modification) ; sinon une ligne vide. */
  lignesInitiales?: LigneSaisie[];
}) {
  const idCatalogue = useId();
  const [lignes, setLignes] = useState<LigneEtat[]>(() =>
    lignesInitiales && lignesInitiales.length > 0
      ? lignesInitiales.map((ligne) => ({ ...ligne, uid: nouvelUid() }))
      : [nouvelleLigne("FOURNITURE", tauxTvaDefaut)],
  );

  const totaux = useMemo(() => calculerTotaux(lignes), [lignes]);
  const net = netAPayer(totaux.totalTtc, acompte);

  function modifier(uid: string, patch: Partial<LigneEtat>) {
    setLignes((precedentes) =>
      precedentes.map((ligne) =>
        ligne.uid === uid ? { ...ligne, ...patch } : ligne,
      ),
    );
  }

  function ajouter(type: TypeLigne) {
    setLignes((precedentes) => [
      ...precedentes,
      nouvelleLigne(type, tauxTvaDefaut),
    ]);
  }

  function retirer(uid: string) {
    setLignes((precedentes) =>
      precedentes.filter((ligne) => ligne.uid !== uid),
    );
  }

  /** Choix d'un produit du catalogue : reprend prix HT, TVA et unité. */
  function choisirProduit(uid: string, saisie: string) {
    const trouve = produits.find(
      (p) =>
        p.nom === saisie ||
        (p.reference ? `${p.nom} — ${p.reference}` === saisie : false),
    );
    if (!trouve) return;
    modifier(uid, {
      designation: trouve.nom,
      prixVenteHt: trouve.prixHt,
      tauxTva: trouve.tauxTva,
      unite: trouve.unite,
      produitId: trouve.id,
    });
  }

  const lignesPourEnvoi: LigneSaisie[] = lignes.map(
    ({ uid: _uid, ...ligne }) => ligne,
  );

  return (
    <div>
      <datalist id={idCatalogue}>
        {produits.map((p) => (
          <option
            key={p.id}
            value={p.reference ? `${p.nom} — ${p.reference}` : p.nom}
          >
            {`${p.prixHt.toFixed(2)} € HT · TVA ${p.tauxTva} % · ${p.unite}`}
          </option>
        ))}
      </datalist>

      <input
        type="hidden"
        name="lignes"
        value={JSON.stringify(lignesPourEnvoi)}
      />

      <div className="space-y-3">
        {lignes.map((ligne, index) => {
          const sansPrix = ligneSansPrixEtQuantite(ligne.type);
          return (
            <article
              key={ligne.uid}
              className="rounded-lg border border-slate-200 bg-slate-50 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  Ligne {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => retirer(ligne.uid)}
                  aria-label={`Supprimer la ligne ${index + 1}`}
                  className="rounded border border-red-200 px-2 py-0.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Supprimer
                </button>
              </div>

              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    Type *
                  </span>
                  <select
                    value={ligne.type}
                    onChange={(e) => {
                      const type = e.target.value as TypeLigne;
                      const sansPrixNouveau = ligneSansPrixEtQuantite(type);
                      modifier(ligne.uid, {
                        type,
                        quantite: sansPrixNouveau ? null : (ligne.quantite ?? 1),
                        unite: sansPrixNouveau ? null : (ligne.unite ?? "pièce"),
                        prixAchatHt: sansPrixNouveau ? null : ligne.prixAchatHt,
                        marge: sansPrixNouveau ? null : ligne.marge,
                        prixVenteHt: sansPrixNouveau ? null : (ligne.prixVenteHt ?? 0),
                      });
                    }}
                    className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                  >
                    {TYPES_LIGNE.map((t) => (
                      <option key={t.valeur} value={t.valeur}>
                        {t.libelle}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-600">
                    Désignation * {sansPrix ? "" : "(texte libre ou catalogue)"}
                  </span>
                  <input
                    type="text"
                    value={ligne.designation}
                    list={sansPrix ? undefined : idCatalogue}
                    onChange={(e) => {
                      modifier(ligne.uid, {
                        designation: e.target.value,
                        produitId: null,
                      });
                      if (!sansPrix) choisirProduit(ligne.uid, e.target.value);
                    }}
                    placeholder={
                      sansPrix
                        ? "Titre de la section ou texte libre"
                        : "Ex. disjoncteur — ou tapez pour chercher le catalogue"
                    }
                    className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                  />
                </label>
              </div>

              <label className="mt-2 block">
                <span className="text-xs font-medium text-slate-600">
                  Description (facultatif)
                </span>
                <input
                  type="text"
                  value={ligne.description ?? ""}
                  onChange={(e) =>
                    modifier(ligne.uid, {
                      description: e.target.value || null,
                    })
                  }
                  className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                />
              </label>

              {!sansPrix && (
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Quantité *
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={ligne.quantite ?? ""}
                      onChange={(e) =>
                        modifier(ligne.uid, {
                          quantite: nombreSaisi(e.target.value),
                        })
                      }
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Unité
                    </span>
                    <input
                      type="text"
                      list={`${idCatalogue}-unites`}
                      value={ligne.unite ?? ""}
                      onChange={(e) =>
                        modifier(ligne.uid, { unite: e.target.value || null })
                      }
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    />
                    <datalist id={`${idCatalogue}-unites`}>
                      {UNITES.map((u) => (
                        <option key={u} value={u} />
                      ))}
                    </datalist>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Prix achat HT (€)
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={ligne.prixAchatHt ?? ""}
                      onChange={(e) => {
                        const prixAchatHt = nombreSaisi(e.target.value);
                        modifier(ligne.uid, {
                          prixAchatHt,
                          prixVenteHt:
                            prixAchatHt !== null && prixAchatHt > 0
                              ? prixVenteLigne({
                                  ...ligne,
                                  prixAchatHt,
                                })
                              : ligne.prixVenteHt,
                        });
                      }}
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Marge (%)
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={ligne.marge ?? ""}
                      onChange={(e) => {
                        const marge = nombreSaisi(e.target.value);
                        modifier(ligne.uid, {
                          marge,
                          prixVenteHt:
                            ligne.prixAchatHt !== null &&
                            ligne.prixAchatHt !== undefined &&
                            ligne.prixAchatHt > 0
                              ? prixVenteLigne({ ...ligne, marge })
                              : ligne.prixVenteHt,
                        });
                      }}
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Prix vente HT (€) *
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={ligne.prixVenteHt ?? ""}
                      onChange={(e) =>
                        modifier(ligne.uid, {
                          prixVenteHt: nombreSaisi(e.target.value),
                        })
                      }
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      Remise (%)
                    </span>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      inputMode="decimal"
                      value={ligne.remise ?? 0}
                      onChange={(e) =>
                        modifier(ligne.uid, {
                          remise: nombreSaisi(e.target.value) ?? 0,
                        })
                      }
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-600">
                      TVA
                    </span>
                    <select
                      value={ligne.tauxTva}
                      onChange={(e) =>
                        modifier(ligne.uid, {
                          tauxTva: Number(e.target.value),
                        })
                      }
                      className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-soleil focus:outline-none"
                    >
                      <option value="21">21 %</option>
                      <option value="6">6 %</option>
                    </select>
                  </label>
                  <p className="flex items-end pb-1.5 text-sm font-semibold text-marine-700">
                    Total HT : {formatEuros(totalLigne(ligne))}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => ajouter("FOURNITURE")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-marine-700 hover:border-soleil"
        >
          + Nouvelle ligne
        </button>
        <button
          type="button"
          onClick={() => ajouter("SECTION")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-marine-700 hover:border-soleil"
        >
          + Section
        </button>
        <button
          type="button"
          onClick={() => ajouter("TEXTE")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-marine-700 hover:border-soleil"
        >
          + Texte
        </button>
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-marine-700">Totaux calculés</h3>
        <dl className="mt-2 space-y-1 text-sm">
          {Object.entries(totaux.htParTaux).map(([taux, ht]) => (
            <div key={taux} className="flex justify-between gap-2">
              <dt className="text-slate-600">
                Total HT (TVA {taux} %) — TVA {formatEuros(totaux.tvaParTaux[Number(taux)] ?? 0)}
              </dt>
              <dd className="font-medium text-marine-700">{formatEuros(ht)}</dd>
            </div>
          ))}
          {lignes.length === 0 && (
            <p className="text-slate-500">
              Aucune ligne : ajoutez au moins une ligne pour chiffrer le devis.
            </p>
          )}
          <div className="flex justify-between gap-2 border-t border-slate-200 pt-1">
            <dt className="text-slate-600">Total HT</dt>
            <dd className="font-medium text-marine-700">{formatEuros(totaux.totalHt)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-600">TVA</dt>
            <dd className="font-medium text-marine-700">{formatEuros(totaux.totalTva)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-slate-700">Total TTC</dt>
            <dd className="font-semibold text-marine-700">{formatEuros(totaux.totalTtc)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="font-semibold text-slate-700">Net à payer</dt>
            <dd className="font-semibold text-marine-700">{formatEuros(net)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-slate-500">
          Les totaux sont calculés automatiquement à partir des lignes.
          {produits.length === 0 &&
            " Aucun produit au catalogue pour l'instant : les désignations se saisissent en texte libre."}
        </p>
      </div>
    </div>
  );
}
