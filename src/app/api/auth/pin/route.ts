import { NextRequest, NextResponse } from "next/server";
import { verifyPin } from "@/lib/pin";
import { createSessionCookie } from "@/lib/session";

// Règles du PIN (identiques à l'application actuelle) :
// 4 à 8 chiffres, 5 essais faux = blocage 15 minutes, session de 12 heures.
// Limitation en mémoire pour la phase 1 — elle sera déplacée en base
// de données en phase 1b, avec la création et le changement du code.
const MAX_TENTATIVES = 5;
const DUREE_BLOCAGE_MS = 15 * 60 * 1000;
const DUREE_SESSION_MS = 12 * 60 * 60 * 1000;

type EtatTentatives = { nombre: number; bloqueJusquau: number };
const tentatives = new Map<string, EtatTentatives>();

function enregistrerEchec(ip: string): void {
  const precedent = tentatives.get(ip) ?? { nombre: 0, bloqueJusquau: 0 };
  const nombre = precedent.nombre + 1;
  tentatives.set(ip, {
    nombre,
    bloqueJusquau:
      nombre >= MAX_TENTATIVES ? Date.now() + DUREE_BLOCAGE_MS : 0,
  });
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnu";
  const maintenant = Date.now();
  const etat = tentatives.get(ip);
  if (etat && etat.bloqueJusquau > maintenant) {
    return NextResponse.json(
      { erreur: "Trop de tentatives. Réessayez dans 15 minutes." },
      { status: 429 },
    );
  }

  const { pin } = (await req.json().catch(() => ({}))) as { pin?: unknown };
  const hashStocke = process.env.PIN_HASH;
  const secret = process.env.SESSION_SECRET;
  if (!hashStocke || !secret) {
    return NextResponse.json(
      {
        erreur:
          "PIN non configuré. Générez un code PIN (npm run generer-pin) et définissez PIN_HASH et SESSION_SECRET dans les variables d'environnement — voir README.",
      },
      { status: 503 },
    );
  }

  if (typeof pin !== "string" || !/^[0-9]{4,8}$/.test(pin)) {
    enregistrerEchec(ip);
    return NextResponse.json({ erreur: "Code PIN invalide." }, { status: 400 });
  }

  const ok = await verifyPin(pin, hashStocke);
  if (!ok) {
    enregistrerEchec(ip);
    return NextResponse.json({ erreur: "Code PIN incorrect." }, { status: 401 });
  }

  tentatives.delete(ip);
  const cookie = await createSessionCookie(secret, DUREE_SESSION_MS);
  const reponse = NextResponse.json({ ok: true });
  reponse.cookies.set("lg_session", cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: DUREE_SESSION_MS / 1000,
    path: "/",
  });
  return reponse;
}
