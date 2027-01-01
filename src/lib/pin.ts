// Code PIN — PBKDF2, 100 000 itérations, SHA-256.
// Mêmes règles que l'application actuelle : 4 à 8 chiffres,
// verrouillage 15 minutes après 5 codes faux, session de 12 heures.
// Le code PIN lui-même n'est jamais stocké : seul son hash
// (format sel:iterations:hash) est conservé dans PIN_HASH.

const ITERATIONS = 100_000;
const LONGUEUR_CLE = 32;

function versHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function depuisHex(hex: string): Uint8Array {
  const octets = new Uint8Array(hex.length / 2);
  for (let i = 0; i < octets.length; i++) {
    octets[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return octets;
}

function comparaisonSecurisee(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  return difference === 0;
}

async function deriver(pin: string, sel: Uint8Array): Promise<ArrayBuffer> {
  const cle = await globalThis.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return globalThis.crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: sel.buffer as ArrayBuffer, iterations: ITERATIONS, hash: "SHA-256" },
    cle,
    LONGUEUR_CLE * 8,
  );
}

/** Génère le hash à mettre dans PIN_HASH (script scripts/generer-pin.mjs). */
export async function hashPin(pin: string): Promise<string> {
  const sel = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const derive = await deriver(pin, sel);
  return `${versHex(sel.buffer as ArrayBuffer)}:${ITERATIONS}:${versHex(derive)}`;
}

/** Vérifie un code PIN contre le hash stocké dans PIN_HASH. */
export async function verifyPin(pin: string, stocke: string): Promise<boolean> {
  const parties = stocke.split(":");
  if (parties.length !== 3) return false;
  const [selHex, iterationsTexte, hashHex] = parties;
  if (Number(iterationsTexte) !== ITERATIONS) return false;
  try {
    const sel = depuisHex(selHex);
    const derive = await deriver(pin, sel);
    return comparaisonSecurisee(new Uint8Array(derive), depuisHex(hashHex));
  } catch {
    return false;
  }
}
