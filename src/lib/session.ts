// Session — cookie signé HMAC-SHA-256.
// Format : v1.<expirationEpochMs>.<signature base64url>
// La signature est calculée avec SESSION_SECRET (variable d'environnement).
// Utilise Web Crypto (crypto.subtle) : fonctionne dans le middleware Edge
// comme dans les routes API Node.

const ENCODER = new TextEncoder();

function versBase64Url(buffer: ArrayBuffer): string {
  const binaire = String.fromCharCode(...new Uint8Array(buffer));
  return btoa(binaire).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function depuisBase64Url(texte: string): Uint8Array {
  const normalise = texte.replace(/-/g, "+").replace(/_/g, "/");
  const complete = normalise + "=".repeat((4 - (normalise.length % 4)) % 4);
  const binaire = atob(complete);
  const octets = new Uint8Array(binaire.length);
  for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
  return octets;
}

async function signer(secret: string, donnees: string): Promise<string> {
  const cle = await globalThis.crypto.subtle.importKey(
    "raw",
    ENCODER.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const signature = await globalThis.crypto.subtle.sign(
    "HMAC",
    cle,
    ENCODER.encode(donnees),
  );
  return versBase64Url(signature);
}

/** Crée la valeur du cookie de session pour une durée donnée (ms). */
export async function createSessionCookie(
  secret: string,
  dureeMs: number,
): Promise<string> {
  const expiration = Date.now() + dureeMs;
  const donnees = `v1.${expiration}`;
  const signature = await signer(secret, donnees);
  return `${donnees}.${signature}`;
}

/** Vérifie un cookie de session : format, expiration et signature. */
export async function verifySessionCookie(
  cookie: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!cookie) return false;
  const parties = cookie.split(".");
  if (parties.length !== 3 || parties[0] !== "v1") return false;
  const expiration = Number(parties[1]);
  if (!Number.isFinite(expiration) || expiration <= Date.now()) return false;
  const donnees = `v1.${parties[1]}`;
  const attendue = await signer(secret, donnees);
  const fournie = depuisBase64Url(parties[2]);
  const attendueOctets = depuisBase64Url(attendue);
  if (fournie.length !== attendueOctets.length) return false;
  let difference = 0;
  for (let i = 0; i < fournie.length; i++) {
    difference |= fournie[i] ^ attendueOctets[i];
  }
  return difference === 0;
}
