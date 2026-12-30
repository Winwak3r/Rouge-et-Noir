-- Choix de l'administrateur : les joueurs peuvent-ils inviter ? (oui par défaut, comme avant)
ALTER TABLE "League" ADD COLUMN "membersCanInvite" BOOLEAN NOT NULL DEFAULT true;

-- Invitations à usage unique (lien, QR code ou code), valables 7 jours
CREATE TABLE "LeagueInvite" (
    "code" TEXT NOT NULL,
    "leagueId" TEXT NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedById" TEXT,
    "usedAt" TIMESTAMP(3),
    CONSTRAINT "LeagueInvite_pkey" PRIMARY KEY ("code")
);
CREATE INDEX "LeagueInvite_leagueId_idx" ON "LeagueInvite"("leagueId");
ALTER TABLE "LeagueInvite" ADD CONSTRAINT "LeagueInvite_leagueId_fkey" FOREIGN KEY ("leagueId") REFERENCES "League"("id") ON DELETE CASCADE ON UPDATE CASCADE;
