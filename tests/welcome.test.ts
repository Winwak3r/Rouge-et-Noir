import { test } from "node:test";
import assert from "node:assert/strict";
import { isNewUser, revealConcerned, welcomeCookie, NEW_USER_DAYS } from "../src/lib/welcome.ts";

const day = 24 * 3600 * 1000;
test("nouveau joueur : inscrit depuis moins de 7 jours", () => {
  const now = new Date("2026-10-25T12:00:00Z");
  assert.equal(isNewUser(new Date(now.getTime() - 1000), now), true);                 // vient de s'inscrire
  assert.equal(isNewUser(new Date(now.getTime() - (NEW_USER_DAYS - 1) * day), now), true);
  assert.equal(isNewUser(new Date(now.getTime() - (NEW_USER_DAYS + 1) * day), now), false); // ancien joueur : pas de bienvenue
});
test("révélation : seulement si le joueur était inscrit avant le départ de la course", () => {
  const race = new Date("2026-10-25T20:00:00Z");
  assert.equal(revealConcerned(new Date("2026-10-20T10:00:00Z"), race), true);        // inscrit avant : concerné
  assert.equal(revealConcerned(new Date("2026-10-25T21:00:00Z"), race), false);       // inscrit après la course : pas concerné
  assert.equal(revealConcerned(new Date("2026-10-25T20:00:00Z"), race), false);       // inscrit au départ : trop tard pour pronostiquer
});
test("cookie de bienvenue propre à chaque joueur", () => {
  assert.notEqual(welcomeCookie("a"), welcomeCookie("b"));
});

import { parseTheme, THEME_COOKIE } from "../src/lib/theme.ts";
test("thème : clair par défaut, sombre seulement si demandé", () => {
  assert.equal(parseTheme("light"), "light");
  assert.equal(parseTheme("dark"), "dark");
  assert.equal(parseTheme(undefined), "light");
  assert.equal(parseTheme("n'importe quoi"), "light");
  assert.equal(THEME_COOKIE, "theme");
});
