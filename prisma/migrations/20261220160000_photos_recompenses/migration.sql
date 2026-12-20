-- Photos des récompenses de ligue (une par place récompensée)
CREATE TABLE "LeagueRewardImage" (
    "leagueId" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "type" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LeagueRewardImage_pkey" PRIMARY KEY ("leagueId","slot")
);

ALTER TABLE "LeagueRewardImage" ADD CONSTRAINT "LeagueRewardImage_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE CASCADE ON UPDATE CASCADE;
