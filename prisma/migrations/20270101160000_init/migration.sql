-- Migration initiale — schéma complet de la phase 1 (+ Setting, TentativePin).
-- Générée à la main à partir de prisma/schema.prisma (Prisma 5.22, Postgres).
-- Appliquée par `prisma migrate deploy` pendant le build Vercel.

-- CreateEnum
CREATE TYPE "StatutProjet" AS ENUM ('EN_PREPARATION', 'EN_COURS', 'TERMINE', 'ANNULE');
CREATE TYPE "StatutDevis" AS ENUM ('BROUILLON', 'ENVOYE', 'ACCEPTE', 'REFUSE', 'EXPIRE');
CREATE TYPE "StatutFacture" AS ENUM ('BROUILLON', 'ENVOYEE', 'PAYEE', 'EN_RETARD', 'ANNULEE');

-- CreateTable
CREATE TABLE "Client" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT,
    "email" TEXT,
    "telephone" TEXT,
    "adresse" TEXT,
    "codePostal" TEXT,
    "ville" TEXT,
    "pays" TEXT NOT NULL DEFAULT 'Belgique',
    "numeroTva" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Projet" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "statut" "StatutProjet" NOT NULL DEFAULT 'EN_PREPARATION',
    "clientId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Projet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Devis" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,
    "clientId" INTEGER NOT NULL,
    "projetId" INTEGER,
    "statut" "StatutDevis" NOT NULL DEFAULT 'BROUILLON',
    "tauxTva" INTEGER NOT NULL DEFAULT 21,
    "totalHt" DECIMAL(10,2) NOT NULL,
    "totalTva" DECIMAL(10,2) NOT NULL,
    "totalTtc" DECIMAL(10,2) NOT NULL,
    "dateEmission" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateValidite" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Devis_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Facture" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,
    "clientId" INTEGER NOT NULL,
    "projetId" INTEGER,
    "statut" "StatutFacture" NOT NULL DEFAULT 'BROUILLON',
    "tauxTva" INTEGER NOT NULL DEFAULT 21,
    "totalHt" DECIMAL(10,2) NOT NULL,
    "totalTva" DECIMAL(10,2) NOT NULL,
    "totalTtc" DECIMAL(10,2) NOT NULL,
    "referenceStructuree" TEXT,
    "dateEmission" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateEcheance" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Facture_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Produit" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "description" TEXT,
    "prixHt" DECIMAL(10,2) NOT NULL,
    "tauxTva" INTEGER NOT NULL DEFAULT 21,
    "unite" TEXT NOT NULL DEFAULT 'pièce',
    "reference" TEXT,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Produit_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Paiement" (
    "id" SERIAL NOT NULL,
    "factureId" INTEGER NOT NULL,
    "montant" DECIMAL(10,2) NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "methode" TEXT,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Paiement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Setting" (
    "cle" TEXT NOT NULL,
    "valeur" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Setting_pkey" PRIMARY KEY ("cle")
);

CREATE TABLE "TentativePin" (
    "ip" TEXT NOT NULL,
    "nombre" INTEGER NOT NULL DEFAULT 0,
    "bloqueJusquau" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TentativePin_pkey" PRIMARY KEY ("ip")
);

-- CreateIndex
CREATE UNIQUE INDEX "Devis_numero_key" ON "Devis"("numero");
CREATE UNIQUE INDEX "Facture_numero_key" ON "Facture"("numero");
CREATE UNIQUE INDEX "Facture_referenceStructuree_key" ON "Facture"("referenceStructuree");
CREATE UNIQUE INDEX "Produit_reference_key" ON "Produit"("reference");
CREATE INDEX "Projet_clientId_idx" ON "Projet"("clientId");
CREATE INDEX "Devis_clientId_idx" ON "Devis"("clientId");
CREATE INDEX "Devis_projetId_idx" ON "Devis"("projetId");
CREATE INDEX "Facture_clientId_idx" ON "Facture"("clientId");
CREATE INDEX "Facture_projetId_idx" ON "Facture"("projetId");
CREATE INDEX "Paiement_factureId_idx" ON "Paiement"("factureId");

-- AddForeignKey
ALTER TABLE "Projet" ADD CONSTRAINT "Projet_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Devis" ADD CONSTRAINT "Devis_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Devis" ADD CONSTRAINT "Devis_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "Projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Facture" ADD CONSTRAINT "Facture_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Facture" ADD CONSTRAINT "Facture_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "Projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Paiement" ADD CONSTRAINT "Paiement_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
