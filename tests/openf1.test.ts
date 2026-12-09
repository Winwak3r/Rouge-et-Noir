// Données explicitement fictives (format de la réponse OpenF1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOpenF1Drivers, matchOpenF1, openF1Country } from "../src/lib/openf1.ts";
import { effectiveLineup, selectableDrivers, UNCONFIRMED_TEAM, type DriverRow } from "../src/lib/lineup.ts";

const row = (n: number, acr: string, name: string, extra: object = {}) => ({ driver_number: n, name_acronym: acr, full_name: name, team_name: "Écurie Test", team_colour: "3671C6", country_code: "NED", ...extra });

test("pays OpenF1 -> drapeau", () => {
  assert.equal(openF1Country("NED"), "nl");
  assert.equal(openF1Country("gbr"), "gb");
  assert.equal(openF1Country("MON"), "mc");
  assert.equal(openF1Country("ZZZ"), null);
  assert.equal(openF1Country(null), null);
});

test("lecture : couleur valide, doublons par numéro (le dernier gagne), lignes invalides ignorées", () => {
  const out = parseOpenF1Drivers([
    row(1, "VER", "Max VERSTAPPEN", { team_name: "Ancienne" }),
    row(1, "VER", "Max VERSTAPPEN"),
    row(2, "ABC", "Ada TEST", { team_colour: "pas-une-couleur", country_code: "XXX" }),
    { driver_number: "x" },
    null,
  ]);
  assert.equal(out.length, 2);
  const ver = out.find((d) => d.number === 1)!;
  assert.deepEqual([ver.team, ver.color, ver.country], ["Écurie Test", "3671c6", "nl"]);
  const abc = out.find((d) => d.number === 2)!;
  assert.deepEqual([abc.color, abc.country], [null, null]);
  assert.deepEqual(parseOpenF1Drivers({ detail: "erreur" }), []);
  // photo officielle : seulement une adresse https
  const h = parseOpenF1Drivers([row(1, "VER", "Max VERSTAPPEN", { headshot_url: "https://media.formula1.com/x/ver.png" }), row(2, "ABC", "Ada TEST", { headshot_url: "http://exemple.test/a.png" }), row(3, "DEF", "Bob TEST")]);
  assert.deepEqual(h.map((d) => d.headshot), ["https://media.formula1.com/x/ver.png", null, null]);
  // une ligne ultérieure sans photo ne fait pas perdre la photo connue
  const keep = parseOpenF1Drivers([row(1, "VER", "Max VERSTAPPEN", { headshot_url: "https://media.formula1.com/x/ver.png" }), row(1, "VER", "Max VERSTAPPEN", { headshot_url: null })]);
  assert.equal(keep[0].headshot, "https://media.formula1.com/x/ver.png");
});

test("rapprochement : acronyme d'abord, sinon mêmes mots du nom (ordre et casse ignorés)", () => {
  const styles = parseOpenF1Drivers([row(1, "VER", "Max VERSTAPPEN"), row(24, "ZHO", "ZHOU Guanyu"), row(7, "INC", "Inconnu PERSONNE")]);
  const rows = [{ id: "a", code: "VER", fullName: "Max Verstappen" }, { id: "b", code: null, fullName: "Guanyu Zhou" }];
  const m = matchOpenF1(styles, rows);
  assert.equal(m.get("a")?.number, 1);
  assert.equal(m.get("b")?.number, 24);
  assert.equal(m.size, 2);                        // « Inconnu PERSONNE » : non apparié, ignoré
});

const D = (id: string, name: string, team: string, extra: Partial<DriverRow> = {}): DriverRow => ({ id, apiId: id, season: 2099, fullName: name, code: null, team, active: true, ...extra });
test("écurie OpenF1 prioritaire, couleur et numéro repris dans la composition", () => {
  const l = effectiveLineup([D("a", "Ada Test", "Écurie Un", { inOpenF1: true, teamOpenF1: "Écurie Un Racing", teamColor: "ff0000", number: 7, countryCode: "fr" })], [], 2099);
  assert.deepEqual([l[0].team, l[0].color, l[0].number, l[0].countryCode], ["Écurie Un Racing", "ff0000", 7, "fr"]);
});
test("écurie choisie à la main : la couleur est celle de cette écurie", () => {
  const roster = [D("a", "Ada Test", "Écurie Un", { inOpenF1: true, teamColor: "ff0000" }), D("r", "Remi Réserve", "Réserve", { active: false })];
  const l = effectiveLineup(roster, [{ driverId: "r", absent: false, team: "Écurie Un" }], 2099);
  assert.equal(l.find((d) => d.id === "r")!.color, "ff0000");
  const inconnue = effectiveLineup(roster, [{ driverId: "r", absent: false, team: "Écurie Inconnue" }], 2099);
  assert.equal(inconnue.find((d) => d.id === "r")!.color, null);
});
test("un pilote « Écurie à confirmer » devient proposable dès qu'OpenF1 donne son écurie", () => {
  const roster = [D("x", "Xavier Inconnu", UNCONFIRMED_TEAM, { inOpenF1: true }), D("y", "Yann Connu", UNCONFIRMED_TEAM, { inOpenF1: true, teamOpenF1: "Écurie Deux" })];
  assert.deepEqual(selectableDrivers(effectiveLineup(roster, [], 2099)).map((d) => d.id), ["y"]);
});

test("liste par défaut : uniquement les pilotes d'OpenF1 (dernier week-end), jamais ceux de Jolpica", () => {
  const roster = [
    D("a", "Ada Test", "Écurie Un", { inOpenF1: true, teamOpenF1: "Écurie Un Racing", teamColor: "ff0000", number: 7, countryCode: "fr" }),
    D("b", "Bob Parti", "Jolpica Deux", { inOpenF1: false }),                      // a couru plus tôt, absent du dernier week-end
    D("c", "Cléo Nouvelle", "Jolpica Trois", { active: false, inOpenF1: true, teamOpenF1: "Écurie Trois", teamColor: "00ff00" }),
  ];
  const l = effectiveLineup(roster, [], 2099);
  assert.deepEqual(l.map((d) => d.id).sort(), ["a", "c"]);
  assert.deepEqual([l.find((d) => d.id === "a")!.team, l.find((d) => d.id === "a")!.color], ["Écurie Un Racing", "ff0000"]);
  assert.deepEqual(effectiveLineup([D("b", "Bob Parti", "Jolpica Deux", { inOpenF1: false })], [], 2099), []); // pas de repli sur une autre source
});
test("nom d'affichage OpenF1 : prénom + nom, sinon nom complet remis en forme", () => {
  const [a, b] = parseOpenF1Drivers([row(1, "VER", "Max VERSTAPPEN", { first_name: "Max", last_name: "Verstappen" }), row(2, "ZHO", "ZHOU GUANYU")]);
  assert.equal(a.displayName, "Max Verstappen");
  assert.equal(b.displayName, "Zhou Guanyu");
});
