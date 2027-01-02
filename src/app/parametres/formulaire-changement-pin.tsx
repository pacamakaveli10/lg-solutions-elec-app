"use client";

import { useState } from "react";

export default function FormulaireChangementPin() {
  const [pinActuel, setPinActuel] = useState("");
  const [nouveauPin, setNouveauPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  function seulementChiffres(valeur: string): string {
    return valeur.replace(/[^0-9]/g, "").slice(0, 8);
  }

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    setMessage("");
    setEnCours(true);
    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "changer",
          pinActuel,
          nouveauPin,
          confirmation,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessage("Code PIN changé. Utilisez le nouveau code à la prochaine ouverture.");
        setPinActuel("");
        setNouveauPin("");
        setConfirmation("");
      } else {
        setErreur(data.erreur || "Changement impossible. Réessayez.");
      }
    } catch {
      setErreur("Impossible de joindre le serveur. Réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="mt-4 space-y-4">
      <label className="block">
        <span className="label">
          Code PIN actuel
        </span>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]{4,8}"
          maxLength={8}
          required
          value={pinActuel}
          onChange={(e) => setPinActuel(seulementChiffres(e.target.value))}
          className="input"
          placeholder="••••"
        />
      </label>
      <label className="block">
        <span className="label">
          Nouveau code PIN (4 à 8 chiffres)
        </span>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]{4,8}"
          maxLength={8}
          required
          value={nouveauPin}
          onChange={(e) => setNouveauPin(seulementChiffres(e.target.value))}
          className="input"
          placeholder="••••"
        />
      </label>
      <label className="block">
        <span className="label">
          Confirmez le nouveau code PIN
        </span>
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]{4,8}"
          maxLength={8}
          required
          value={confirmation}
          onChange={(e) => setConfirmation(seulementChiffres(e.target.value))}
          className="input"
          placeholder="••••"
        />
      </label>

      {erreur && (
        <p role="alert" className="alert-error">
          {erreur}
        </p>
      )}
      {message && (
        <p role="status" className="alert-success">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={enCours || nouveauPin.length < 4}
        className="btn btn-primary"
      >
        {enCours ? "Changement…" : "Changer le code PIN"}
      </button>
    </form>
  );
}
