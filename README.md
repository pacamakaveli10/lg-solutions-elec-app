# LG Solutions Elec — Application de gestion

Application de gestion de LG Solutions Elec (électricité générale, panneaux
solaires, bornes de recharge — Waterloo) : tableau de bord, clients, projets,
devis convertibles en factures, acomptes, factures de situation, avoirs,
paiements et relances, catalogue, TVA belge, référence de paiement structurée
et export Peppol UBL.

Ce dépôt est la reconstruction « en vrai code » de l'application. Le code
appartient à LG Solutions Elec, fichier par fichier.

## État — Phase 1 : le socle

- [x] Squelette Next.js (App Router) + TypeScript + Tailwind
- [x] Schéma de base de données Postgres (Prisma)
- [x] Page de connexion par code PIN (interface + logique minimale)
- [x] Écrans de base : tableau de bord, clients, devis, factures
- [ ] Phase 1b : authentification PIN complète, connexion à la base de données,
      CRUD clients / devis / factures
- [ ] Phase 2 : gestion complète (projets, acomptes, situations, avoirs,
      paiements, relances, catalogue, TVA, référence structurée, Peppol UBL)
- [ ] Phase 3 : synchronisation Costructor en lecture seule et migration des
      données réelles
- [ ] Phase 4 : Designer solaire (Google Solar API, Maps, Earth 3D) et
      document d'offre client PDF
- [ ] Phase 5 : open-source, quand le propriétaire le décide (licence à
      choisir, suppression des données privées)

L'application actuelle (hébergée par Muse) reste l'outil de travail tant que
la nouvelle version n'est pas vérifiée, phase par phase.

## Stack

- **Next.js 14** (App Router) + **TypeScript** + **Tailwind CSS**
- **Postgres** via **Prisma** (Supabase ou Neon — choix à faire en phase 1b)
- **Vercel** pour l'hébergement et le déploiement automatique depuis GitHub
- **Code PIN** : 4 à 8 chiffres, verrouillage 15 minutes après 5 codes faux,
  session de 12 heures (mêmes règles que l'application actuelle)

## Démarrage en local

```bash
npm install
cp .env.example .env.local
# Remplissez DATABASE_URL, PIN_HASH et SESSION_SECRET dans .env.local
npm run dev
```

## Variables d'environnement

| Variable         | Contenu                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`   | Chaîne de connexion Postgres                                            |
| `PIN_HASH`       | Hash PBKDF2 du code PIN — voir « Code PIN » ci-dessous                  |
| `SESSION_SECRET` | Chaîne aléatoire longue, signature des sessions                         |

Sur Vercel : **Settings > Environment Variables**. Jamais dans le code.

## Code PIN

Le code PIN est celui du propriétaire. Il n'est jamais demandé en discussion
ni écrit dans le dépôt. Pour générer son hash :

```bash
npm run generer-pin
# puis : node scripts/generer-pin.mjs 1234
```

Copiez la valeur `PIN_HASH=...` affichée dans les variables d'environnement
(Vercel ou `.env.local`). Le code PIN lui-même ne quitte jamais votre tête.

## Sécurité et RGPD

- **Aucun secret dans le code** : ni clé Google, ni identifiant Costructor, ni
  TVA, ni IBAN, ni données clients réelles. Tout passe par les variables
  d'environnement de Vercel.
- **Dépôt privé** tant que les données privées n'ont pas été retirées et que
  la licence open-source n'a pas été choisie.
- **Lecture seule vers Costructor** : la synchronisation lit, elle n'écrit
  jamais sans accord explicite du propriétaire.
- **Aucune donnée de démonstration** : pas de faux clients, pas de faux
  montants. Les écrans affichent un état vide tant que la base n'est pas
  branchée.

## Licence

À choisir avant toute publication open-source (phase 5).
