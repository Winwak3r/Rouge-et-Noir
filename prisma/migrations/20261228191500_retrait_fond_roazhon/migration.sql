-- Fond d'écran « Roazhon Park » retiré de la boutique : les joueurs qui l'avaient repassent au fond du site
-- (les achats restent dans l'historique, sans remboursement)
UPDATE "User" SET "wallpaper" = NULL WHERE "wallpaper" = 'roazhon';
