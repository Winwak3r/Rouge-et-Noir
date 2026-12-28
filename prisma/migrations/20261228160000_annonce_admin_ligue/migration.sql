-- Ligues : annonce au joueur nommé administrateur (fenêtre à sa prochaine visite)
ALTER TABLE "LeagueMember" ADD COLUMN "adminNotice" BOOLEAN NOT NULL DEFAULT false;
