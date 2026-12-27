-- Le Triskell : parrainage et achats de la boutique (les gains se recalculent à partir des pronostics)
ALTER TABLE "User" ADD COLUMN "referralCode" TEXT;
ALTER TABLE "User" ADD COLUMN "referredById" TEXT;
CREATE UNIQUE INDEX "User_referralCode_key" ON "User"("referralCode");
ALTER TABLE "User" ADD CONSTRAINT "User_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TYPE "TriskellOrderStatus" AS ENUM ('PENDING', 'DONE', 'CANCELLED');

CREATE TABLE "TriskellPurchase" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "cost" INTEGER NOT NULL,
    "season" TEXT NOT NULL,
    "drawYear" INTEGER,
    "status" "TriskellOrderStatus" NOT NULL DEFAULT 'DONE',
    "details" TEXT,
    "leagueId" TEXT,
    "bonusKind" "BonusKind",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "handledAt" TIMESTAMP(3),

    CONSTRAINT "TriskellPurchase_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TriskellPurchase_userId_idx" ON "TriskellPurchase"("userId");
CREATE INDEX "TriskellPurchase_season_item_idx" ON "TriskellPurchase"("season", "item");
ALTER TABLE "TriskellPurchase" ADD CONSTRAINT "TriskellPurchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
