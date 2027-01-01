import { NextRequest, NextResponse } from "next/server";
import { hashPin, verifyPin } from "@/lib/pin";
import { createSessionCookie, verifySessionCookie } from "@/lib/session";
import {
  getPinHash,
  setPinHash,
  pinEstConfigure,
} from "@/lib/pin-stockage";
import {
  tentativeBloquee,
  enregistrerEchecPin,
  reinitialiserTentativesPin,
} from "@/lib/tentatives";

// Règles du PIN (identiques à l'application actuelle) :
// 4 à 8 chiffres, 5 essais faux = blocage 15 minutes, session de 12 heures.
// Le hash est stocké en base (table Setting), avec repli sur PIN_HASH.
// La limitation des tentatives est en base (table TentativePin).
const DUREE_SESSION_MS = 12 * 60 * 60 * 1000;
const PIN_VALIDE = /^[0-9]{4,8}$/;

function ipDe(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "inconnu";
}

function avecSession(cookie: string): NextResponse {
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

export async function POST(req: NextRequest) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    return NextResponse.json(
      { erreur: "Session non configurée (SESSION_SECRET manquant)." },
      { status: 503 },
    );
  }

  const corps = (await req.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!corps || typeof corps !== "object") {
    return NextResponse.json({ erreur: "Requête invalide." }, { status: 400 });
  }
  const action =
    typeof corps.action === "string" ? corps.action : "connecter";
  const ip = ipDe(req);

  // --- Changer le code PIN (session valide + code actuel requis) ---
  if (action === "changer") {
    const cookie = req.cookies.get("lg_session")?.value;
    if (!cookie || !(await verifySessionCookie(cookie, secret))) {
      return NextResponse.json(
        { erreur: "Session expirée. Reconnectez-vous." },
        { status: 401 },
      );
    }
    const pinActuel = corps.pinActuel;
    const nouveauPin = corps.nouveauPin;
    const confirmation = corps.confirmation;
    if (
      typeof pinActuel !== "string" ||
      typeof nouveauPin !== "string" ||
      typeof confirmation !== "string"
    ) {
      return NextResponse.json(
        { erreur: "Champs manquants." },
        { status: 400 },
      );
    }
    if (!PIN_VALIDE.test(nouveauPin) || nouveauPin !== confirmation) {
      return NextResponse.json(
        {
          erreur:
            "Le nouveau code doit avoir 4 à 8 chiffres et être identique dans les deux champs.",
        },
        { status: 400 },
      );
    }
    const hashStocke = await getPinHash();
    if (!hashStocke || !(await verifyPin(pinActuel, hashStocke))) {
      return NextResponse.json(
        { erreur: "Code PIN actuel incorrect." },
        { status: 401 },
      );
    }
    try {
      await setPinHash(await hashPin(nouveauPin));
    } catch {
      return NextResponse.json(
        { erreur: "Base de données indisponible. Réessayez." },
        { status: 503 },
      );
    }
    return NextResponse.json({ ok: true });
  }

  // --- Créer le code PIN (première ouverture, aucun PIN existant) ---
  if (action === "configurer") {
    if (await pinEstConfigure()) {
      return NextResponse.json(
        { erreur: "Un code PIN existe déjà." },
        { status: 409 },
      );
    }
    const pin = corps.pin;
    const confirmation = corps.confirmation;
    if (typeof pin !== "string" || typeof confirmation !== "string") {
      return NextResponse.json(
        { erreur: "Champs manquants." },
        { status: 400 },
      );
    }
    if (!PIN_VALIDE.test(pin) || pin !== confirmation) {
      return NextResponse.json(
        {
          erreur:
            "Le code doit avoir 4 à 8 chiffres et être identique dans les deux champs.",
        },
        { status: 400 },
      );
    }
    try {
      await setPinHash(await hashPin(pin));
    } catch {
      return NextResponse.json(
        { erreur: "Base de données indisponible. Réessayez." },
        { status: 503 },
      );
    }
    const cookie = await createSessionCookie(secret, DUREE_SESSION_MS);
    return avecSession(cookie);
  }

  // --- Se connecter avec le code PIN ---
  try {
    if (await tentativeBloquee(ip)) {
      return NextResponse.json(
        { erreur: "Trop de tentatives. Réessayez dans 15 minutes." },
        { status: 429 },
      );
    }
  } catch {
    // Base indisponible : on continue sans limitation, la vérification
    // du code s'applique toujours.
  }

  const pin = corps.pin;
  const hashStocke = await getPinHash();
  if (!hashStocke) {
    return NextResponse.json(
      {
        erreur:
          "Aucun code PIN n'est configuré. Créez-en un à la première ouverture.",
      },
      { status: 503 },
    );
  }
  if (typeof pin !== "string" || !PIN_VALIDE.test(pin)) {
    try {
      await enregistrerEchecPin(ip);
    } catch {
      // Base indisponible : on signale quand même l'erreur.
    }
    return NextResponse.json({ erreur: "Code PIN invalide." }, { status: 400 });
  }

  const ok = await verifyPin(pin, hashStocke);
  if (!ok) {
    try {
      await enregistrerEchecPin(ip);
    } catch {
      // Base indisponible : on signale quand même l'erreur.
    }
    return NextResponse.json(
      { erreur: "Code PIN incorrect." },
      { status: 401 },
    );
  }

  try {
    await reinitialiserTentativesPin(ip);
  } catch {
    // Non bloquant.
  }
  const cookie = await createSessionCookie(secret, DUREE_SESSION_MS);
  return avecSession(cookie);
}
