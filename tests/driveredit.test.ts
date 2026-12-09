// Données explicitement fictives.
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateDriverInput, splitName, teamsFrom, COUNTRIES } from "../src/lib/driverEdit.ts";
import { matchResultDriver } from "../src/lib/lineup.ts";

const teams = ["Écurie Un", "Écurie Deux"];
const ok = { firstName: " Ada ", lastName: "Test", code: "ate", number: "7", country: "fr", team: "écurie un" };

test("pilote valide : champs nettoyés, code en majuscules, écurie au nom exact de la liste", () => {
  const r = validateDriverInput(ok, teams);
  assert.equal(r.ok, true);
  if (r.ok) assert.deepEqual(r.data, { firstName: "Ada", lastName: "Test", fullName: "Ada Test", code: "ATE", number: 7, country: "fr", team: "Écurie Un" });
});
test("refus : code, numéro, pays, écurie, noms", () => {
  const bad = (p: object) => { const r = validateDriverInput({ ...ok, ...p }, teams); return r.ok ? null : r.error; };
  assert.ok(bad({ code: "AB" }));
  assert.ok(bad({ code: "A1B" }));
  assert.ok(bad({ number: "100" }));
  assert.ok(bad({ number: "-1" }));
  assert.ok(bad({ number: "" }));
  assert.ok(bad({ country: "zz" }));
  assert.ok(bad({ team: "Écurie Inconnue" }));
  assert.ok(bad({ firstName: "" }));
  assert.ok(bad({ lastName: "<b>" }));
});
test("liste de pays : codes uniques, drapeaux utilisables", () => {
  assert.equal(new Set(COUNTRIES.map((c) => c.code)).size, COUNTRIES.length);
  assert.ok(COUNTRIES.every((c) => /^[a-z]{2}$/.test(c.code) && c.name.length > 2));
});
test("prénom / nom : colonnes si présentes, sinon découpage avec particules", () => {
  assert.deepEqual(splitName("Nyck de Vries"), { firstName: "Nyck", lastName: "de Vries" });
  assert.deepEqual(splitName("Andrea Kimi Antonelli"), { firstName: "Andrea Kimi", lastName: "Antonelli" });
  assert.deepEqual(splitName("Max Verstappen", "Max", "Verstappen"), { firstName: "Max", lastName: "Verstappen" });
  assert.deepEqual(splitName("Madonna"), { firstName: "", lastName: "Madonna" });
});
test("écuries proposées : celles qui existent, avec leur couleur, sans doublon ni écurie sans couleur", () => {
  const t = teamsFrom([
    { team: "Jolpica A", teamOpenF1: "Écurie A", teamColor: "ff0000" },
    { team: "Jolpica A", teamOpenF1: "Écurie A", teamColor: "ff0000" },
    { team: "Écurie B", teamOpenF1: null, teamColor: "00ff00" },
    { team: "Sans couleur", teamOpenF1: null, teamColor: null },
  ]);
  assert.deepEqual(t, [{ name: "Écurie A", color: "ff0000" }, { name: "Écurie B", color: "00ff00" }]);
});
test("résultat Jolpica -> notre pilote : identifiant, sinon code, sinon mêmes mots du nom", () => {
  const rows = [{ apiId: "of1:2099:ada-test", code: "ATE", fullName: "Ada Test" }, { apiId: "ancien_id", code: null, fullName: "Bob Essai" }];
  assert.equal(matchResultDriver({ id: "ancien_id", code: null, name: "" }, rows)?.apiId, "ancien_id");
  assert.equal(matchResultDriver({ id: "x", code: "ATE", name: "" }, rows)?.apiId, "of1:2099:ada-test");
  assert.equal(matchResultDriver({ id: "x", code: null, name: "Test ADA" }, rows)?.apiId, "of1:2099:ada-test");
  assert.equal(matchResultDriver({ id: "x", code: "ZZZ", name: "Inconnu Total" }, rows), null);
});

import { deletionMode } from "../src/lib/driverEdit.ts";
import { effectiveLineup, type DriverRow } from "../src/lib/lineup.ts";
test("suppression : effacé s'il n'a jamais servi, sinon archivé (historique ou pilote OpenF1)", () => {
  assert.equal(deletionMode({ predictions: 0, results: 0, fromOpenF1: false }), "delete");
  assert.equal(deletionMode({ predictions: 2, results: 0, fromOpenF1: false }), "archive");
  assert.equal(deletionMode({ predictions: 0, results: 5, fromOpenF1: false }), "archive");
  assert.equal(deletionMode({ predictions: 0, results: 0, fromOpenF1: true }), "archive"); // sinon la synchronisation le recréerait
});
test("un pilote archivé n'est jamais proposé, même avec un aménagement", () => {
  const D = (id: string, extra: Partial<DriverRow> = {}): DriverRow => ({ id, apiId: id, season: 2099, fullName: id, code: null, team: "Écurie Un", active: true, inOpenF1: true, ...extra });
  const roster = [D("a"), D("b", { archived: true })];
  assert.deepEqual(effectiveLineup(roster, [], 2099).map((d) => d.id), ["a"]);
  assert.deepEqual(effectiveLineup(roster, [{ driverId: "b", absent: false, team: "Écurie Un" }], 2099).map((d) => d.id), ["a"]);
});

import { driverCountry } from "../src/lib/driverCountry.ts";
test("pays d'un pilote : la valeur enregistrée prime, sinon pays connu d'après le code", () => {
  assert.equal(driverCountry({ countryCode: "fr", code: "VER" }), "fr");      // valeur enregistrée (OpenF1 ou saisie)
  assert.equal(driverCountry({ countryCode: null, code: "VER" }), "nl");      // repli d'après le code
  assert.equal(driverCountry({ countryCode: null, code: "ver" }), "nl");
  assert.equal(driverCountry({ countryCode: null, code: "ZZZ" }), null);
  assert.equal(driverCountry({ countryCode: null, code: null }), null);
});
