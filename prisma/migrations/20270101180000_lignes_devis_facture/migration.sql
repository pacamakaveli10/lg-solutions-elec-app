-- Migration — lignes détaillées devis/factures façon Costructor
-- (demandes de la vidéo « DEVIS FACTURE » du 01/01/2027).
-- Nouveaux modèles LigneDevis / LigneFacture, nouveaux statuts de devis
-- A_FACTURER et FACTURE, en-tête de devis enrichi, lien facture → devis.
-- Appliquée par `prisma migrate deploy` pendant le build Vercel.
-- Les devis/factures existants (totaux forfaitaires, sans lignes) sont
-- conservés tels quels : leurs totaux restent affichés.

-- Nouveaux statuts de devis : on recrée l'enum (ALTER TYPE ... ADD VALUE
-- est interdit dans un bloc de transaction, or `migrate deploy` en utilise un).
-- Le DEFAULT de la colonne doit être retiré avant le changement de type
-- (Postgres ne peut pas le convertir automatiquement, erreur 42804),
-- puis remis après.
ALTER TABLE "Devis" ALTER COLUMN "statut" DROP DEFAULT;
CREATE TYPE "StatutDevis_new" AS ENUM ('BROUILLON', 'ENVOYE', 'ACCEPTE', 'A_FACTURER', 'FACTURE', 'REFUSE', 'EXPIRE');
ALTER TABLE "Devis" ALTER COLUMN "statut" TYPE "StatutDevis_new" USING ("statut"::text::"StatutDevis_new");
ALTER TYPE "StatutDevis" RENAME TO "StatutDevis_old";
ALTER TYPE "StatutDevis_new" RENAME TO "StatutDevis";
ALTER TABLE "Devis" ALTER COLUMN "statut" SET DEFAULT 'BROUILLON';
DROP TYPE "StatutDevis_old";

-- CreateEnum
CREATE TYPE "TypeLigne" AS ENUM ('FOURNITURE', 'MAIN_OEUVRE', 'SOUS_TRAITANCE', 'TEXTE', 'SECTION');

-- En-tête de devis façon Costructor
ALTER TABLE "Devis" ADD COLUMN "adresseTravaux" TEXT;
ALTER TABLE "Devis" ADD COLUMN "intituleChantier" TEXT;
ALTER TABLE "Devis" ADD COLUMN "visitePrealable" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Devis" ADD COLUMN "debutTravaux" TIMESTAMP(3);
ALTER TABLE "Devis" ADD COLUMN "dureeEstimee" INTEGER;
ALTER TABLE "Devis" ADD COLUMN "dureeUnite" TEXT;
ALTER TABLE "Devis" ADD COLUMN "acompte" DECIMAL(10,2);
ALTER TABLE "Devis" ADD COLUMN "nomInterne" TEXT;
ALTER TABLE "Devis" ADD COLUMN "notesBasPage" TEXT;
ALTER TABLE "Devis" ADD COLUMN "signatureElectronique" BOOLEAN NOT NULL DEFAULT false;

-- Lien facture → devis source, et champs de facturation
ALTER TABLE "Facture" ADD COLUMN "devisId" INTEGER;
ALTER TABLE "Facture" ADD COLUMN "datePrestation" TIMESTAMP(3);
ALTER TABLE "Facture" ADD COLUMN "numeroBonCommande" TEXT;

-- CreateTable
CREATE TABLE "LigneDevis" (
    "id" SERIAL NOT NULL,
    "devisId" INTEGER NOT NULL,
    "type" "TypeLigne" NOT NULL DEFAULT 'FOURNITURE',
    "designation" TEXT NOT NULL,
    "description" TEXT,
    "quantite" DECIMAL(10,3),
    "unite" TEXT,
    "prixAchatHt" DECIMAL(10,2),
    "marge" DECIMAL(5,2),
    "prixVenteHt" DECIMAL(10,2),
    "remise" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "tauxTva" INTEGER NOT NULL DEFAULT 21,
    "totalHt" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "produitId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LigneDevis_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LigneFacture" (
    "id" SERIAL NOT NULL,
    "factureId" INTEGER NOT NULL,
    "type" "TypeLigne" NOT NULL DEFAULT 'FOURNITURE',
    "designation" TEXT NOT NULL,
    "description" TEXT,
    "quantite" DECIMAL(10,3),
    "unite" TEXT,
    "prixAchatHt" DECIMAL(10,2),
    "marge" DECIMAL(5,2),
    "prixVenteHt" DECIMAL(10,2),
    "remise" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "tauxTva" INTEGER NOT NULL DEFAULT 21,
    "totalHt" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "ordre" INTEGER NOT NULL DEFAULT 0,
    "produitId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "LigneFacture_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LigneDevis_devisId_idx" ON "LigneDevis"("devisId");
CREATE INDEX "LigneDevis_produitId_idx" ON "LigneDevis"("produitId");
CREATE INDEX "LigneFacture_factureId_idx" ON "LigneFacture"("factureId");
CREATE INDEX "LigneFacture_produitId_idx" ON "LigneFacture"("produitId");
CREATE INDEX "Facture_devisId_idx" ON "Facture"("devisId");

-- AddForeignKey
ALTER TABLE "LigneDevis" ADD CONSTRAINT "LigneDevis_devisId_fkey" FOREIGN KEY ("devisId") REFERENCES "Devis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LigneDevis" ADD CONSTRAINT "LigneDevis_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "Produit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LigneFacture" ADD CONSTRAINT "LigneFacture_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LigneFacture" ADD CONSTRAINT "LigneFacture_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "Produit"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Facture" ADD CONSTRAINT "Facture_devisId_fkey" FOREIGN KEY ("devisId") REFERENCES "Devis"("id") ON DELETE SET NULL ON UPDATE CASCADE;
