import { test } from "node:test";
import assert from "node:assert/strict";
import { isSessionOpen, canSeeOthers } from "../src/lib/lock.ts";
import { validatePrediction } from "../src/lib/predictionRules.ts";

const gp = { qualifyingAt: new Date("2030-01-01T14:00:00Z"), raceAt: new Date("2030-01-02T14:00:00Z") }; // date fictive
test("ouvert avant, clos à l'heure pile et après", () => {
  assert.equal(isSessionOpen(gp, "QUALIFYING", new Date("2030-01-01T13:59:59Z")), true);
  assert.equal(isSessionOpen(gp, "QUALIFYING", new Date("2030-01-01T14:00:00Z")), false);
  assert.equal(isSessionOpen(gp, "RACE", new Date("2030-01-01T14:00:00Z")), true);
});
test("pronostics des autres cachés tant que ouvert", () => {
  assert.equal(canSeeOthers(gp, "QUALIFYING", new Date("2030-01-01T10:00:00Z")), false);
  assert.equal(canSeeOthers(gp, "QUALIFYING", new Date("2030-01-01T15:00:00Z")), true);
});
const active = new Set(["a", "b", "c", "d"]);
test("validation : doublon, taille, pilote inconnu, type", () => {
  assert.equal(validatePrediction("QUALIFYING", ["a", "b", "c"], active).ok, true);
  assert.equal(validatePrediction("QUALIFYING", ["a", "a", "c"], active).ok, false);
  assert.equal(validatePrediction("QUALIFYING", ["a", "b"], active).ok, false);
  assert.equal(validatePrediction("QUALIFYING", ["a", "b", "z"], active).ok, false);
  assert.equal(validatePrediction("QUALIFYING", "abc", active).ok, false);
});

import { sessionDeadline } from "../src/lib/lock.ts";
import { SESSION_SIZE } from "../src/lib/predictionRules.ts";
test("Sprint : session inexistante = jamais ouverte ni visible", () => {
  const sans = { qualifyingAt: new Date("2030-01-01T14:00:00Z"), raceAt: new Date("2030-01-02T14:00:00Z") };
  assert.equal(isSessionOpen(sans, "SPRINT", new Date("2029-12-01T00:00:00Z")), false);
  assert.equal(canSeeOthers(sans, "SPRINT", new Date("2031-01-01T00:00:00Z")), false);
  assert.equal(sessionDeadline(sans, "SPRINT"), null);
});
test("Sprint : verrou à l'heure du Sprint, indépendant des qualifs", () => {
  const avec = { qualifyingAt: new Date("2030-01-01T14:00:00Z"), raceAt: new Date("2030-01-02T14:00:00Z"), sprintAt: new Date("2030-01-01T10:00:00Z") };
  const t = new Date("2030-01-01T11:00:00Z");
  assert.equal(isSessionOpen(avec, "SPRINT", t), false);
  assert.equal(isSessionOpen(avec, "QUALIFYING", t), true);
  assert.equal(canSeeOthers(avec, "SPRINT", t), true);
});
test("Sprint : 5 pilotes sans doublon", () => {
  const act = new Set(["a", "b", "c", "d", "e", "f"]);
  assert.equal(SESSION_SIZE.SPRINT, 5);
  assert.equal(validatePrediction("SPRINT", ["a", "b", "c", "d", "e"], act).ok, true);
  assert.equal(validatePrediction("SPRINT", ["a", "b", "c", "d", "d"], act).ok, false);
  assert.equal(validatePrediction("SPRINT", ["a", "b", "c"], act).ok, false);
});
