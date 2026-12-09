import { test } from "node:test";
import assert from "node:assert/strict";
import { validateRules, parseStoredRules, rulesFromForm } from "../src/lib/scoringRules.ts";
import { DEFAULT_RULES, scoreSession, maxPoints } from "../src/lib/scoring.ts";

test("le barème par défaut est valide", () => assert.equal(validateRules(DEFAULT_RULES).ok, true));

test("refus : mauvaise longueur, valeur négative ou décimale, trop grande, règle inconnue", () => {
  const bad = (patch: any) => validateRules({ ...structuredClone(DEFAULT_RULES), ...patch }).ok;
  assert.equal(bad({ exactPoints: { ...DEFAULT_RULES.exactPoints, SPRINT: [5, 3, 3, 2] } }), false);
  assert.equal(bad({ exactPoints: { ...DEFAULT_RULES.exactPoints, QUALIFYING: [5, -1, 2] } }), false);
  assert.equal(bad({ exactPoints: { ...DEFAULT_RULES.exactPoints, QUALIFYING: [5, 2.5, 2] } }), false);
  assert.equal(bad({ exactPoints: { ...DEFAULT_RULES.exactPoints, RACE: [101, 4, 4, 3, 3, 2, 2, 2, 2, 2] } }), false);
  assert.equal(bad({ missPolicy: "n'importe quoi" }), false);
  assert.equal(bad({ missPoints: 3 }), false); // dépasse le plus petit barème exact (2)
  assert.equal(validateRules(null).ok, false);
});

test("barème personnalisé appliqué par le moteur de calcul", () => {
  const v = validateRules({ exactPoints: { SPRINT: [10, 6, 6, 4, 4], QUALIFYING: [8, 5, 3], RACE: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] }, missPoints: 1, missPolicy: "in-top-n" });
  assert.equal(v.ok, true);
  if (!v.ok) return;
  const official = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"];
  assert.equal(scoreSession("RACE", official.slice(0, 10), official, v.rules).total, 101);
  assert.equal(maxPoints("QUALIFYING", v.rules), 16);
  assert.equal(scoreSession("QUALIFYING", ["a", "c", "z"], official, v.rules).total, 8 + 1 + 0);
});

test("barème illisible en base : retour au barème par défaut", () => {
  assert.deepEqual(parseStoredRules({ nimporte: "quoi" }), DEFAULT_RULES);
  assert.deepEqual(parseStoredRules(JSON.parse(JSON.stringify(DEFAULT_RULES))), DEFAULT_RULES);
});

test("lecture du formulaire : entiers stricts", () => {
  const fd = new FormData();
  for (let i = 1; i <= 5; i++) fd.set(`s${i}`, String(DEFAULT_RULES.exactPoints.SPRINT[i - 1]));
  for (let i = 1; i <= 3; i++) fd.set(`q${i}`, String(DEFAULT_RULES.exactPoints.QUALIFYING[i - 1]));
  for (let i = 1; i <= 10; i++) fd.set(`r${i}`, String(DEFAULT_RULES.exactPoints.RACE[i - 1]));
  fd.set("miss", "1"); fd.set("policy", "in-top-n");
  assert.equal(validateRules(rulesFromForm(fd)).ok, true);
  fd.set("q2", "3.5");
  assert.equal(validateRules(rulesFromForm(fd)).ok, false);
  fd.set("q2", "");
  assert.equal(validateRules(rulesFromForm(fd)).ok, false);
});
