"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function FormulaireConnexion({
  configurationRequise,
}: {
  configurationRequise: boolean;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  function seulementChiffres(valeur: string): string {
    return valeur.replace(/[^0-9]/g, "").slice(0, 8);
  }

  async function soumettre(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    setEnCours(true);
    try {
      const res = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          configurationRequise
            ? { action: "configurer", pin, confirmation }
            : { action: "connecter", pin },
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        router.push("/");
        router.refresh();
      } else {
        setErreur(
          data.erreur || "Code incorrect. Vérifiez votre code PIN et réessayez.",
        );
        setPin("");
        setConfirmation("");
      }
    } catch {
      setErreur("Impossible de joindre le serveur. Réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="mx-auto mt-10 max-w-sm card p-6">
      <div className="text-center">
        <span
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sun-500 text-2xl font-bold text-navy-700"
        >
          ☀
        </span>
        <h1 className="mt-3 text-xl font-bold text-navy-700">
          LG Solutions Elec
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {configurationRequise
            ? "Première ouverture : créez votre code PIN."
            : "Entrez votre code PIN pour ouvrir l'application."}
        </p>
      </div>

      <form onSubmit={soumettre} className="mt-6 space-y-4">
        <label className="block">
          <span className="label">
            {configurationRequise ? "Nouveau code PIN" : "Code PIN"} (4 à 8
            chiffres)
          </span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            pattern="[0-9]{4,8}"
            maxLength={8}
            required
            value={pin}
            onChange={(e) => setPin(seulementChiffres(e.target.value))}
            className="input text-center text-2xl tracking-[0.5em]"
            placeholder="••••"
          />
        </label>

        {configurationRequise && (
          <label className="block">
            <span className="label">
              Confirmez le code PIN
            </span>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{4,8}"
              maxLength={8}
              required
              value={confirmation}
              onChange={(e) =>
                setConfirmation(seulementChiffres(e.target.value))
              }
              className="input text-center text-2xl tracking-[0.5em]"
              placeholder="••••"
            />
          </label>
        )}

        {erreur && (
          <p role="alert" className="alert-error">
            {erreur}
          </p>
        )}

        <button
          type="submit"
          disabled={enCours || pin.length < 4}
          className="w-full rounded bg-navy-700 px-4 py-2 font-semibold text-white hover:bg-navy-600 disabled:opacity-50"
        >
          {enCours
            ? "Vérification…"
            : configurationRequise
              ? "Créer mon code PIN"
              : "Ouvrir l'application"}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-slate-500">
        {configurationRequise
          ? "Notez votre code : il ne pourra pas être récupéré. Seul son hash est conservé."
          : "5 codes faux = blocage de 15 minutes. Session de 12 heures."}
      </p>
    </div>
  );
}
