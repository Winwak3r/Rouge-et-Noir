import { test } from "node:test";
import assert from "node:assert/strict";
import { hasIncompleteSession, INCOMPLETE_MESSAGE } from "../src/lib/predictionInput.ts";

test("session incomplète : au moins un pilote saisi mais pas tous (une session vide ou complète ne bloque pas)", () => {
  const open = [{ key: "QUALIFYING" as const }, { key: "RACE" as const }];
  const ten = Array.from({ length: 10 }, (_, i) => `d${i}`);
  assert.equal(hasIncompleteSession(open, { QUALIFYING: ["", "", ""], RACE: Array(10).fill("") }), false);              // tout vide : pas bloquant
  assert.equal(hasIncompleteSession(open, { QUALIFYING: ["a", "b", "c"], RACE: Array(10).fill("") }), false);          // une complète, une vide
  assert.equal(hasIncompleteSession(open, { QUALIFYING: ["a", "b", "c"], RACE: ten }), false);                         // tout complet
  assert.equal(hasIncompleteSession(open, { QUALIFYING: ["a", "", ""], RACE: Array(10).fill("") }), true);             // 1 pilote sur 3 : bloquant
  assert.equal(hasIncompleteSession(open, { QUALIFYING: ["a", "b", "c"], RACE: [...ten.slice(0, 9), ""] }), true);     // 9 pilotes sur 10 : bloquant
  assert.equal(INCOMPLETE_MESSAGE, "Une session est incomplète. Complète-la ou réinitialise-la.");
});
