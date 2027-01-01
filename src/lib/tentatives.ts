import { prisma } from "@/lib/prisma";

// Limitation des tentatives de code PIN, en base de données :
// 5 codes faux = blocage 15 minutes. En base, la limitation fonctionne
// sur plusieurs instances, contrairement à la mémoire en phase 1.

const MAX_TENTATIVES = 5;
const DUREE_BLOCAGE_MS = 15 * 60 * 1000;

/** Vrai si cette adresse IP est actuellement bloquée. */
export async function tentativeBloquee(ip: string): Promise<boolean> {
  const etat = await prisma.tentativePin.findUnique({ where: { ip } });
  return !!etat?.bloqueJusquau && etat.bloqueJusquau.getTime() > Date.now();
}

/** Enregistre un code faux ; bloque après 5 tentatives. */
export async function enregistrerEchecPin(ip: string): Promise<void> {
  const etat = await prisma.tentativePin.findUnique({ where: { ip } });
  const nombre = (etat?.nombre ?? 0) + 1;
  await prisma.tentativePin.upsert({
    where: { ip },
    update: {
      nombre,
      bloqueJusquau:
        nombre >= MAX_TENTATIVES
          ? new Date(Date.now() + DUREE_BLOCAGE_MS)
          : null,
    },
    create: {
      ip,
      nombre,
      bloqueJusquau:
        nombre >= MAX_TENTATIVES
          ? new Date(Date.now() + DUREE_BLOCAGE_MS)
          : null,
    },
  });
}

/** Réinitialise les tentatives après une connexion réussie. */
export async function reinitialiserTentativesPin(ip: string): Promise<void> {
  await prisma.tentativePin
    .delete({ where: { ip } })
    .catch(() => undefined);
}
