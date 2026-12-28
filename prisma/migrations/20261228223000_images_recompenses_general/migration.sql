-- Images des lots du bandeau « Les récompenses de la saison » (Général R&N)
CREATE TABLE "GeneralRewardImage" (
    "slot" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "type" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "GeneralRewardImage_pkey" PRIMARY KEY ("slot")
);
