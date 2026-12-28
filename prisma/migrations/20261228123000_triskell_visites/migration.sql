-- Triskells : jours de visite du site (bonus de connexion)
CREATE TABLE "TriskellVisit" (
    "userId" TEXT NOT NULL,
    "day" TEXT NOT NULL,

    CONSTRAINT "TriskellVisit_pkey" PRIMARY KEY ("userId","day")
);

ALTER TABLE "TriskellVisit" ADD CONSTRAINT "TriskellVisit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
