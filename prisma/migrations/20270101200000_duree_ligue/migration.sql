-- Durée de la ligue : fin de saison (vide) ou date de fin choisie par l'administrateur
ALTER TABLE "League" ADD COLUMN "endsAt" TIMESTAMP(3);
