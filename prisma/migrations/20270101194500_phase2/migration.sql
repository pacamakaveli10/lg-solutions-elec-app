-- Migration — phase 2 (première vague) : acomptes, factures de situation,
-- avoirs, relances, et statut de facture PARTIELLEMENT_PAYEE.
-- Appliquée par `prisma migrate deploy` pendant le build Vercel.

-- Nouveau statut de facture : on recrée l'enum (ALTER TYPE ... ADD VALUE
-- est interdit dans un bloc de transaction, or `migrate deploy` en utilise un).
-- Le DEFAULT de la colonne doit être retiré avant le changement de type
-- (Postgres ne peut pas le convertir automatiquement, erreur 42804),
-- puis remis après.
ALTER TABLE "Facture" ALTER COLUMN "statut" DROP DEFAULT;
CREATE TYPE "StatutFacture_new" AS ENUM ('BROUILLON', 'ENVOYEE', 'PAYEE', 'PARTIELLEMENT_PAYEE', 'EN_RETARD', 'ANNULEE');
ALTER TABLE "Facture" ALTER COLUMN "statut" TYPE "StatutFacture_new" USING ("statut"::text::"StatutFacture_new");
ALTER TYPE "StatutFacture" RENAME TO "StatutFacture_old";
ALTER TYPE "StatutFacture_new" RENAME TO "StatutFacture";
ALTER TABLE "Facture" ALTER COLUMN "statut" SET DEFAULT 'BROUILLON';
DROP TYPE "StatutFacture_old";

-- CreateEnum
CREATE TYPE "MoyenRelance" AS ENUM ('TELEPHONE', 'EMAIL', 'COURRIER');

-- CreateTable
CREATE TABLE "Acompte" (
    "id" SERIAL NOT NULL,
    "devisId" INTEGER,
    "factureId" INTEGER,
    "montant" DECIMAL(10,2) NOT NULL,
    "dateVersement" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "methode" TEXT,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Acompte_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Situation" (
    "id" SERIAL NOT NULL,
    "devisId" INTEGER,
    "projetId" INTEGER,
    "avancement" DECIMAL(5,2) NOT NULL,
    "factureId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Situation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Situation_factureId_key" UNIQUE ("factureId")
);

CREATE TABLE "Avoir" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,
    "factureId" INTEGER NOT NULL,
    "dateEmission" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "montant" DECIMAL(10,2) NOT NULL,
    "motif" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Avoir_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Avoir_numero_key" UNIQUE ("numero")
);

CREATE TABLE "Relance" (
    "id" SERIAL NOT NULL,
    "factureId" INTEGER NOT NULL,
    "dateRelance" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "moyen" "MoyenRelance" NOT NULL,
    "commentaire" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Relance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Acompte_devisId_idx" ON "Acompte"("devisId");
CREATE INDEX "Acompte_factureId_idx" ON "Acompte"("factureId");
CREATE INDEX "Situation_devisId_idx" ON "Situation"("devisId");
CREATE INDEX "Situation_projetId_idx" ON "Situation"("projetId");
CREATE INDEX "Avoir_factureId_idx" ON "Avoir"("factureId");
CREATE INDEX "Relance_factureId_idx" ON "Relance"("factureId");

-- AddForeignKey
ALTER TABLE "Acompte" ADD CONSTRAINT "Acompte_devisId_fkey" FOREIGN KEY ("devisId") REFERENCES "Devis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Acompte" ADD CONSTRAINT "Acompte_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Situation" ADD CONSTRAINT "Situation_devisId_fkey" FOREIGN KEY ("devisId") REFERENCES "Devis"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Situation" ADD CONSTRAINT "Situation_projetId_fkey" FOREIGN KEY ("projetId") REFERENCES "Projet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Situation" ADD CONSTRAINT "Situation_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Avoir" ADD CONSTRAINT "Avoir_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Relance" ADD CONSTRAINT "Relance_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE CASCADE ON UPDATE CASCADE;
