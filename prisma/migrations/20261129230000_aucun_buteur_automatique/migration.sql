-- « Aucun buteur » automatique (0 but rennais pronostiqué) à 1 point, et pas de trésor en Coupe de France.

-- 1. Conserver l'ancien barème par défaut (version 3, « Aucun buteur » à 2 points) pour les matchs déjà notés avec lui
INSERT INTO "ScoringRuleSet" ("id", "version", "rules", "isActive", "createdAt")
SELECT 'rules_v3_defaut', 3,
  '{"points":{"exact":4,"goalDiff":2,"outcome":1,"wrong":0,"missing":-1},"knockoutScoreBasis":"AFTER_EXTRA_TIME","scorerBonus":{"oddsDivisor":2,"minBonus":1,"maxBonus":6},"noScorerBonus":2,"scorerFallback":{"mode":"FIXED","fixedBonus":1},"bonusQuotas":{"MENHIRS":2,"CREPE_FLAMBEE":2,"BIGOUDEN":2}}'::jsonb,
  NOT EXISTS (SELECT 1 FROM "ScoringRuleSet"), NOW()
WHERE NOT EXISTS (SELECT 1 FROM "ScoringRuleSet" WHERE "version" = 3);

-- 2. Nouvelle version active : le barème actif, avec « Aucun buteur » à 1 point
INSERT INTO "ScoringRuleSet" ("id", "version", "rules", "isActive", "createdAt")
SELECT 'rules_aucun_buteur_auto', (SELECT MAX("version") FROM "ScoringRuleSet") + 1,
  jsonb_set(r."rules"::jsonb, '{noScorerBonus}', '1'::jsonb, true), true, NOW()
FROM "ScoringRuleSet" r
WHERE r."isActive"
ORDER BY r."version" DESC
LIMIT 1;
UPDATE "ScoringRuleSet" SET "isActive" = false WHERE "id" <> 'rules_aucun_buteur_auto' AND EXISTS (SELECT 1 FROM "ScoringRuleSet" WHERE "id" = 'rules_aucun_buteur_auto');

-- 3. Pronostics des matchs pas encore commencés : mise en conformité
--    au moins un but rennais → plus d'« Aucun buteur » (buteur à choisir)
UPDATE "Prediction" p SET "noScorerPick" = false
FROM "Match" m
WHERE p."matchId" = m."id" AND m."kickoffAt" > NOW() AND p."lockedAt" IS NULL AND p."rennesGoals" > 0 AND p."noScorerPick" = true;
--    0 but rennais → « Aucun buteur » d'office
UPDATE "Prediction" p SET "noScorerPick" = true, "scorerId" = NULL
FROM "Match" m
WHERE p."matchId" = m."id" AND m."kickoffAt" > NOW() AND p."lockedAt" IS NULL AND p."rennesGoals" = 0 AND p."noScorerPick" = false;

-- 4. Trésors déjà posés sur un match de Coupe de France à venir : rendus
DELETE FROM "BonusUse" b
USING "Match" m
WHERE b."matchId" = m."id" AND m."competition" = 'COUPE_DE_FRANCE' AND m."kickoffAt" > NOW();
