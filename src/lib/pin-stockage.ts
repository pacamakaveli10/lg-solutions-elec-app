import { prisma } from "@/lib/prisma";

// Stockage du hash du code PIN.
// Priorité : table Setting en base, puis variable d'environnement PIN_HASH.
// Le code PIN lui-même n'est jamais stocké, seulement son hash
// (format sel:iterations:hash, PBKDF2 100 000 itérations).

const CLE_PIN = "pin_hash";

/** Hash du PIN : en base d'abord, PIN_HASH sinon. Null si aucun PIN. */
export async function getPinHash(): Promise<string | null> {
  try {
    const reglage = await prisma.setting.findUnique({
      where: { cle: CLE_PIN },
    });
    if (reglage) return reglage.valeur;
  } catch {
    // Base indisponible : repli sur la variable d'environnement.
  }
  return process.env.PIN_HASH || null;
}

/** Enregistre (ou remplace) le hash du PIN en base. */
export async function setPinHash(hash: string): Promise<void> {
  await prisma.setting.upsert({
    where: { cle: CLE_PIN },
    update: { valeur: hash },
    create: { cle: CLE_PIN, valeur: hash },
  });
}

/** Vrai si un code PIN existe (en base ou via PIN_HASH). */
export async function pinEstConfigure(): Promise<boolean> {
  return (await getPinHash()) !== null;
}
