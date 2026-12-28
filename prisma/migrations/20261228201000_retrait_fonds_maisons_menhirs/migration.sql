-- Fonds d'écran « Les maisons à pans de bois » et « Les Menhirs » retirés de la boutique :
-- les joueurs qui les avaient repassent au fond du site (achats conservés dans l'historique, sans remboursement)
UPDATE "User" SET "wallpaper" = NULL WHERE "wallpaper" IN ('maisons', 'menhirs');
