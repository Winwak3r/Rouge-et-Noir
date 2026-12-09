import { test } from "node:test";
import assert from "node:assert/strict";
import { parseDriverStandings, parseTeamStandings } from "../src/lib/f1Standings.ts";
import { checkLogo, MAX_RASTER_BYTES } from "../src/lib/siteAsset.ts";

const wrap = (key: string, rows: unknown[]) => ({ MRData: { StandingsTable: { StandingsLists: [{ [key]: rows }] } } });

test("classement des pilotes : lecture de la réponse Jolpica (Ergast)", () => {
  const out = parseDriverStandings(wrap("DriverStandings", [
    { position: "1", points: "72", wins: "2", Driver: { code: "ant", givenName: "Kimi", familyName: "Antonelli", nationality: "Italian" }, Constructors: [{ name: "Mercedes" }] },
    { position: "2", points: "63", wins: "1", Driver: { code: "RUS", givenName: "George", familyName: "Russell", nationality: "British" }, Constructors: [{ name: "Ancienne" }, { name: "Mercedes" }] },
    { points: "x", Driver: {} },
  ]));
  assert.deepEqual(out[0], { pos: 1, code: "ANT", name: "Kimi Antonelli", nationality: "Italian", team: "Mercedes", points: 72, wins: 2 });
  assert.equal(out[1].team, "Mercedes");                       // écurie la plus récente
  assert.deepEqual([out[2].pos, out[2].points, out[2].name, out[2].code], [3, 0, "?", null]);   // ligne incomplète : valeurs neutres, pas d'erreur
  assert.deepEqual(parseDriverStandings({}), []);
  assert.deepEqual(parseDriverStandings(null), []);
});
test("classement des écuries", () => {
  const out = parseTeamStandings(wrap("ConstructorStandings", [{ position: "1", points: "135", wins: "3", Constructor: { name: "Mercedes" } }]));
  assert.deepEqual(out, [{ pos: 1, name: "Mercedes", points: 135, wins: 3 }]);
  assert.deepEqual(parseTeamStandings({ MRData: {} }), []);
});
test("logo déposé : formats reconnus d'après le contenu, SVG sans code actif, poids maximal", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]);
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.deepEqual([checkLogo(png), checkLogo(jpg), checkLogo(webp)].map((c) => c.ok && c.mime), ["image/png", "image/jpeg", "image/webp"]);
  const enc = (s: string) => new TextEncoder().encode(s);
  assert.deepEqual(checkLogo(enc('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>')), { ok: true, mime: "image/svg+xml" });
  assert.equal(checkLogo(enc('<svg><script>alert(1)</script></svg>')).ok, false);
  assert.equal(checkLogo(enc('<svg onload="x()"></svg>')).ok, false);
  assert.equal(checkLogo(enc("pas une image")).ok, false);
  assert.equal(checkLogo(new Uint8Array(0)).ok, false);
  const big = new Uint8Array(MAX_RASTER_BYTES + 1); big.set([0x89, 0x50, 0x4e, 0x47]);
  assert.equal(checkLogo(big).ok, false);
});

import { teamColorFor } from "../src/lib/f1Standings.ts";
test("couleur d'une écurie : d'après un de ses pilotes, sinon d'après le nom proche d'une écurie de la base", () => {
  const drivers = [{ team: "Mercedes", code: "ANT" }, { team: "Mercedes", code: "RUS" }, { team: "Inconnue", code: "XXX" }];
  const colorOfCode = (c: string) => (c === "RUS" ? "27f4d2" : null);
  const db = [{ name: "Red Bull Racing", color: "3671c6" }, { name: "Alpine", color: "ff87bc" }, { name: "Haas F1 Team", color: "b6babd" }];
  assert.equal(teamColorFor("Mercedes", drivers, colorOfCode, db), "27f4d2");          // via le pilote RUS (ANT sans couleur connue)
  assert.equal(teamColorFor("Red Bull", [], colorOfCode, db), "3671c6");                // nom contenu dans celui de la base
  assert.equal(teamColorFor("Alpine F1 Team", [], colorOfCode, db), "ff87bc");          // nom de la base contenu dans celui de l'API
  assert.equal(teamColorFor("Haas F1 Team", [], colorOfCode, db), "b6babd");            // même nom
  assert.equal(teamColorFor("Inconnue", drivers, colorOfCode, db), null);               // aucune correspondance : pas de couleur inventée
  assert.equal(teamColorFor("", [], colorOfCode, db), null);
});
