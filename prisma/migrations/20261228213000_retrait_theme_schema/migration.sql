-- Thème « Schéma de jeu » retiré de la boutique : les joueurs qui l'avaient repassent au thème du site
-- (les achats restent dans l'historique, sans remboursement)
UPDATE "User" SET "wallpaper" = NULL WHERE "wallpaper" = 'schema';
