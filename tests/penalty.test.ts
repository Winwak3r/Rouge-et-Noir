import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPenaltyMessage, validateChanges, safeInternalUrl } from "../src/lib/penaltyMessage.ts";
import { parseRaceClassification } from "../src/lib/raceClassification.ts";

test("message type pénalités : annonce, puis chaque pilote avec arrivée officielle et nouvelle place", () => {
  const m = buildPenaltyMessage("Mexico City Grand Prix", [
    { name: "L. Hamilton", from: 2, to: 4 },
    { name: "G. Russell", from: 3, to: 2 },
    { name: "C. Leclerc", from: 4, to: 3 },
  ]);
  assert.equal(m.title, "Classement de la course du GP de Mexico modifié");
  const lines = m.body.split("\n");
  assert.match(lines[0], /^Suite à des pénalités, le classement officiel de la course du GP de Mexico a été modifié\. Le classement général de F1 Pronos a été mis à jour en conséquence\.$/);
  assert.deepEqual(lines.slice(1), ["▲ G. Russell : 3ème → 2ème", "▲ C. Leclerc : 4ème → 3ème", "▼ L. Hamilton : 2ème → 4ème"]);   // classés par nouvelle place
  assert.equal(m.url, "/classement");
  assert.match(buildPenaltyMessage("Japanese Grand Prix", [{ name: "M. Verstappen", from: 1, to: 2 }]).body, /▼ M\. Verstappen : 1er → 2ème/);
});
test("contrôle de la saisie : pilotes distincts, places de 1 à 22, nouvelle place différente", () => {
  assert.equal(validateChanges([]).ok, false);
  assert.equal(validateChanges([{ name: "", from: 1, to: 2 }]).ok, false);
  assert.equal(validateChanges([{ name: "A", from: 1, to: 2 }, { name: "A", from: 3, to: 4 }]).ok, false);        // même pilote deux fois
  assert.equal(validateChanges([{ name: "A", from: 0, to: 2 }]).ok, false);
  assert.equal(validateChanges([{ name: "A", from: 1, to: 23 }]).ok, false);
  assert.equal(validateChanges([{ name: "A", from: 5, to: 5 }]).ok, false);                                        // aucune différence
  assert.equal(validateChanges([{ name: "A", from: null, to: 5 }]).ok, false);
  const ok = validateChanges([{ name: "A", from: 22, to: 1 }, { name: "B", from: 1, to: 22 }]);
  assert.deepEqual(ok.ok && ok.changes.length, 2);
});
test("lien au clic : uniquement une adresse interne", () => {
  assert.equal(safeInternalUrl("/classement"), "/classement");
  assert.equal(safeInternalUrl("https://exemple.test"), "/");
  assert.equal(safeInternalUrl("//exemple.test"), "/");
  assert.equal(safeInternalUrl("javascript:alert(1)"), "/");
});
test("classement d'arrivée : lecture de la réponse Jolpica", () => {
  const out = parseRaceClassification({ MRData: { RaceTable: { Races: [{ Results: [
    { position: "1", Driver: { code: "rus", givenName: "George", familyName: "Russell" }, Constructor: { name: "Mercedes" } },
    { position: "2", Driver: { code: "HAM", givenName: "Lewis", familyName: "Hamilton" }, Constructor: { name: "Ferrari" } },
    { Driver: {} },
  ] }] } } });
  assert.deepEqual(out[0], { pos: 1, code: "RUS", name: "George Russell", team: "Mercedes" });
  assert.equal(out[1].name, "Lewis Hamilton");
  assert.deepEqual([out[2].pos, out[2].name], [3, "?"]);
  assert.deepEqual(parseRaceClassification({}), []);
});
