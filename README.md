# LG Solutions Elec — Application de gestion

Application de gestion de LG Solutions Elec (électricité générale, panneaux
solaires, bornes de recharge — Waterloo) : tableau de bord, clients, projets,
devis convertibles en factures, acomptes, factures de situation, avoirs,
paiements et relances, catalogue, TVA belge, référence de paiement structurée
et export Peppol UBL.

Ce dépôt est la reconstruction « en vrai code » de l'application. Le code
appartient à LG Solutions Elec, fichier par fichier.

## État — Phase 1b : base branchée, PIN complet, CRUD

- [x] Squelette Next.js (App Router) + TypeScript + Tailwind
- [x] Schéma de base de données Postgres (Prisma)
- [x] Page de connexion par code PIN (interface + logique minimale)
- [x] Écrans de base : tableau de bord, clients, devis, factures
- [x] Phase 1b : base Supabase branchée (migrations appliquées au build),
      création du code PIN sur le site, limitation des tentatives en base,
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
- **Postgres** via **Prisma** — **Supabase** (plan gratuit), relié au projet
  Vercel par l'intégration Marketplace
- **Vercel** pour l'hébergement et le déploiement automatique depuis GitHub
- **Code PIN** : 4 à 8 chiffres, verrouillage 15 minutes après 5 codes faux,
  session de 12 heures (mêmes règles que l'application actuelle)

## Base de données

Les migrations Prisma sont appliquées automatiquement pendant le build
Vercel (`prisma migrate deploy && next build`). La connexion passe par le
pooler Supabase (`POSTGRES_PRISMA_URL`) pour l'application et par la
connexion directe (`POSTGRES_URL_NON_POOLING`) pour les migrations — les deux
variables sont posées par l'intégration Supabase sur Vercel.

## Démarrage en local

```bash
npm install
cp .env.example .env.local
# Remplissez POSTGRES_PRISMA_URL et POSTGRES_URL_NON_POOLING dans .env.local
# (tableau de bord Supabase : Project Settings > Database)
# puis : npx prisma migrate deploy
npm run dev
```

## Variables d'environnement

| Variable                  | Contenu                                                                 |
| ------------------------- | ----------------------------------------------------------------------- |
| `POSTGRES_PRISMA_URL`     | Chaîne de connexion Postgres via le pooler (client Prisma)              |
| `POSTGRES_URL_NON_POOLING`| Chaîne de connexion directe (migrations)                                |
| `PIN_HASH`                | Optionnel : hash PBKDF2 du code PIN (repli si aucun PIN en base)        |
| `SESSION_SECRET`          | Chaîne aléatoire longue, signature des sessions                         |

Sur Vercel : **Settings > Environment Variables**. Jamais dans le code.

## Code PIN

Le code PIN est celui du propriétaire. Il n'est jamais demandé en discussion
ni écrit dans le dépôt. À la première ouverture du site, la page de connexion
propose de **créer le code PIN** (4 à 8 chiffres, saisi deux fois) : seul son
hash PBKDF2 est conservé, en base (table `Setting`). Le code peut ensuite
être changé dans **Paramètres** (code actuel demandé).

Autre méthode (optionnelle) : générer un hash avec `npm run generer-pin`
(`node scripts/generer-pin.mjs 1234`) et le mettre dans `PIN_HASH`.

## Sécurité et RGPD

- **Aucun secret dans le code** : ni clé Google, ni identifiant Costructor, ni
  TVA, ni IBAN, ni données clients réelles. Tout passe par les variables
  d'environnement de Vercel.
- **Dépôt privé** tant que les données privées n'ont pas été retirées et que
  la licence open-source n'a pas été choisie.
- **Lecture seule vers Costructor** : la synchronisation lit, elle n'écrit
  jamais sans accord explicite du propriétaire.
- **Aucune donnée de démonstration** : pas de faux clients, pas de faux
  montants. Les écrans affichent un état vide tant que la base est vide.

## Licence

À choisir avant toute publication open-source (phase 5).
