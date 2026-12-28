-- Triskells : crédits faits par un administrateur (affichés dans l'historique du joueur)
CREATE TABLE "TriskellGrant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "adminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TriskellGrant_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TriskellGrant_userId_idx" ON "TriskellGrant"("userId");
ALTER TABLE "TriskellGrant" ADD CONSTRAINT "TriskellGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Crédit Beta-test : 5 000 Tk pour Winwak3r (une seule fois, à la mise en ligne de cette étape)
INSERT INTO "TriskellGrant" ("id", "userId", "amount", "label")
SELECT 'beta-winwak3r-5000', "id", 5000, 'Crédit Beta-test' FROM "User" WHERE lower("pseudo") = lower('Winwak3r');
