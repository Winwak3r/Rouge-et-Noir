import { test } from "node:test";
import assert from "node:assert/strict";
import { userActionError } from "../src/lib/adminRules.ts";
import { validatePrediction } from "../src/lib/predictionRules.ts";

test("gestion des comptes : jamais sur soi-même, rôles cohérents", () => {
  const p = { id: "u2", role: "PARTICIPANT" as const }, a = { id: "u3", role: "ADMIN" as const };
  for (const act of ["disable", "enable", "promote", "demote", "delete"] as const) assert.ok(userActionError("u2", p, act));
  assert.equal(userActionError("u1", p, "disable"), null);
  assert.equal(userActionError("u1", p, "delete"), null);
  assert.equal(userActionError("u1", p, "promote"), null);
  assert.ok(userActionError("u1", a, "promote"));
  assert.equal(userActionError("u1", a, "demote"), null);
  assert.ok(userActionError("u1", p, "demote"));
});
test("résultat manuel : même validation que les pronostics (taille, doublons, pilote connu)", () => {
  const known = new Set(["a", "b", "c", "d", "e"]);
  assert.equal(validatePrediction("SPRINT", ["a", "b", "c", "d", "e"], known).ok, true);
  assert.equal(validatePrediction("SPRINT", ["a", "b", "c", "d", "d"], known).ok, false);
  assert.equal(validatePrediction("SPRINT", ["a", "b", "c", "d", "zz"], known).ok, false);
  assert.equal(validatePrediction("QUALIFYING", ["a", "b"], known).ok, false);
});

import { deadlineChangeError } from "../src/lib/adminRules.ts";
import { parisLocalToUtc, utcToParisLocal } from "../src/lib/parisTime.ts";
import { isSessionOpen, canSeeOthers, sessionDeadline } from "../src/lib/lock.ts";

test("heure de Paris <-> UTC, été et hiver", () => {
  assert.equal(parisLocalToUtc("2030-01-15T15:00")?.toISOString(), "2030-01-15T14:00:00.000Z");
  assert.equal(parisLocalToUtc("2030-07-15T15:00")?.toISOString(), "2030-07-15T13:00:00.000Z");
  assert.equal(parisLocalToUtc("n'importe quoi"), null);
  assert.equal(utcToParisLocal(new Date("2030-07-15T13:00:00Z")), "2030-07-15T15:00");
  assert.equal(utcToParisLocal(parisLocalToUtc("2030-03-31T04:30")!), "2030-03-31T04:30"); // jour de passage à l'heure d'été
});
test("date limite modifiée : verrou et visibilité suivent la date effective", () => {
  const gp = { qualifyingAt: new Date("2030-01-01T14:00:00Z"), raceAt: new Date("2030-01-02T14:00:00Z"), qualifyingDeadline: new Date("2030-01-01T12:00:00Z") };
  const t = new Date("2030-01-01T13:00:00Z"); // avant le début, après la date limite avancée
  assert.equal(isSessionOpen(gp, "QUALIFYING", t), false);
  assert.equal(canSeeOthers(gp, "QUALIFYING", t), true);
  const rouvert = { ...gp, qualifyingDeadline: new Date("2030-01-01T20:00:00Z") }; // rouvert après le début
  const t2 = new Date("2030-01-01T15:00:00Z");
  assert.equal(isSessionOpen(rouvert, "QUALIFYING", t2), true);
  assert.equal(canSeeOthers(rouvert, "QUALIFYING", t2), false);
  assert.equal(sessionDeadline({ ...gp, qualifyingDeadline: null }, "QUALIFYING")?.toISOString(), gp.qualifyingAt.toISOString());
  assert.equal(sessionDeadline(gp, "SPRINT"), null);
});
test("contrôle des changements de date limite", () => {
  const start = new Date("2030-01-01T14:00:00Z"), now = new Date("2030-01-01T15:00:00Z");
  assert.ok(deadlineChangeError({ hasResults: true, newDeadline: new Date("2030-01-01T16:00:00Z"), start, now }));  // réouverture avec résultats
  assert.equal(deadlineChangeError({ hasResults: true, newDeadline: now, start, now }), null);                       // clôture : toujours possible
  assert.equal(deadlineChangeError({ hasResults: true, newDeadline: null, start, now }), null);                       // retour au début
  assert.equal(deadlineChangeError({ hasResults: false, newDeadline: new Date("2030-01-01T16:00:00Z"), start, now }), null);
  assert.ok(deadlineChangeError({ hasResults: false, newDeadline: new Date("2030-02-01T00:00:00Z"), start, now })); // trop loin
});
