import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveLineup, matchManualDriver, normalizeName, type DriverRow } from "../src/lib/lineup.ts";
import { isSessionOpen, canSeeOthers } from "../src/lib/lock.ts";
import { gpCompletion } from "../src/lib/dashboardStats.ts";
import { isReminderDue } from "../src/lib/reminders.ts";

// Données explicitement fictives.
const D = (id: string, name: string, team: string, active = true, season = 2099): DriverRow => ({ id, apiId: id, season, fullName: name, code: null, team, active, inOpenF1: active && season === 2099 }); // « actif » = engagé au dernier week-end (OpenF1)
const roster = [D("a", "Ada Test", "Écurie Un"), D("b", "Bob Essai", "Écurie Un"), D("c", "Cléo Demo", "Écurie Deux"), D("r", "Remi Réserve", "Réserve", false), D("old", "Vieux Pilote", "X", true, 2098)];

test("composition par défaut : pilotes actifs de la saison", () => {
  assert.deepEqual(effectiveLineup(roster, [], 2099).map((d) => d.id).sort(), ["a", "b", "c"]);   // triés par écurie puis par nom
});
test("pilote absent sur un GP : retiré de ce GP seulement", () => {
  const gp1 = effectiveLineup(roster, [{ driverId: "b", absent: true, team: null }], 2099);
  const gp2 = effectiveLineup(roster, [], 2099);
  assert.deepEqual(gp1.map((d) => d.id).sort(), ["a", "c"]);
  assert.equal(gp2.length, 3);                                         // l'autre GP n'est pas touché
});
test("remplaçant ajouté (pilote inactif) avec son écurie du week-end", () => {
  const l = effectiveLineup(roster, [{ driverId: "r", absent: false, team: "Écurie Un" }, { driverId: "b", absent: true, team: null }], 2099);
  assert.deepEqual(l.map((d) => [d.id, d.team]), [["c", "Écurie Deux"], ["a", "Écurie Un"], ["r", "Écurie Un"]]);
  assert.equal(l.find((d) => d.id === "r")!.overridden, true);
});
test("changement d'écurie sur un GP, sans toucher au pilote par défaut", () => {
  const l = effectiveLineup(roster, [{ driverId: "a", absent: false, team: "Écurie Trois" }], 2099);
  assert.equal(l.find((d) => d.id === "a")!.team, "Écurie Trois");
  assert.equal(roster[0].team, "Écurie Un");
  assert.equal(effectiveLineup(roster, [], 2099).find((d) => d.id === "a")!.team, "Écurie Un");
});
test("rapprochement d'un pilote créé à la main avec la source de données", () => {
  const manual = [{ ...D("m1", "José Pérez", "X"), apiId: "manual:jose-1", code: "PER" }];
  assert.equal(normalizeName("José  Pérez"), "jose perez");
  assert.equal(matchManualDriver({ fullName: "Jose Perez", code: null }, manual)?.id, "m1");   // même nom sans accents
  assert.equal(matchManualDriver({ fullName: "Autre Nom", code: "PER" }, manual)?.id, "m1");   // même code
  assert.equal(matchManualDriver({ fullName: "Autre Nom", code: "XYZ" }, manual), null);
});

const gp = { qualifyingAt: new Date("2030-03-15T14:00:00Z"), raceAt: new Date("2030-03-16T14:00:00Z") };
test("Grand Prix annulé : aucune saisie, pas de rappel, pas de visibilité", () => {
  const c = { ...gp, cancelled: true };
  assert.equal(isSessionOpen(gp, "QUALIFYING", new Date("2030-03-01T00:00:00Z")), true);
  assert.equal(isSessionOpen(c, "QUALIFYING", new Date("2030-03-01T00:00:00Z")), false);
  assert.equal(canSeeOthers(c, "QUALIFYING", new Date("2030-03-20T00:00:00Z")), false);
  assert.equal(isReminderDue(c, new Date("2030-03-15T13:30:00Z")), false);
  assert.equal(isReminderDue(gp, new Date("2030-03-15T13:30:00Z")), true);
});
test("GP annulé : exclu du total « GP pronostiqués » et des GP à finaliser", () => {
  const gps = [{ id: "g1", round: 1, country: "Spain" }, { id: "g2", round: 2, country: "Italy", cancelled: true }, { id: "g3", round: 3, country: "USA" }];
  const r = gpCompletion(gps, [{ gpId: "g2", session: "RACE" }, { gpId: "g3", session: "RACE" }]);
  assert.equal(r.total, 2);
  assert.deepEqual(r.unfinished.map((u) => u.round), [3]);
});

import { selectableDrivers, UNCONFIRMED_TEAM } from "../src/lib/lineup.ts";
test("listes de pronostics : les pilotes « Écurie à confirmer » sont écartés", () => {
  const lineup = effectiveLineup([D("a", "Ada Test", "Écurie Un"), D("x", "Xavier Inconnu", UNCONFIRMED_TEAM), D("y", "Yann Inconnu", "Ecurie a confirmer")], [], 2099);
  assert.equal(lineup.length, 3);                                                   // la composition complète reste visible côté administration
  assert.deepEqual(selectableDrivers(lineup).map((d) => d.id), ["a"]);
});
test("un aménagement avec une vraie écurie rend le pilote proposable", () => {
  const lineup = effectiveLineup([D("x", "Xavier Inconnu", UNCONFIRMED_TEAM)], [{ driverId: "x", absent: false, team: "Écurie Un" }], 2099);
  assert.deepEqual(selectableDrivers(lineup).map((d) => d.id), ["x"]);
});
