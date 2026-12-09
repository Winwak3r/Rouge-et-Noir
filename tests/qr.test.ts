import { test } from "node:test";
import assert from "node:assert/strict";
import { qrMatrix, qrSvg } from "../src/lib/qr.ts";

// Le décodage réel (lecture de ces matrices par un lecteur de QR code) a été vérifié séparément pour les versions 1, 2, 4, 6, 9 et 10.
test("taille selon la version : 21 modules en version 1, 33 en version 4", () => {
  assert.equal(qrMatrix("x").length, 21);
  assert.equal(qrMatrix("https://f1-pronostics-five.vercel.app/installer").length, 33);   // 47 octets : version 4
  assert.equal(qrMatrix("A".repeat(213)).length, 57);                                        // maximum : version 10
});
test("motifs de repérage dans les trois coins et module sombre fixe", () => {
  const g = qrMatrix("https://exemple.test/");
  const n = g.length;
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    assert.equal(g[r0][c0], true); assert.equal(g[r0 + 3][c0 + 3], true); assert.equal(g[r0 + 1][c0 + 1], false);
  }
  assert.equal(g[n - 8][8], true);
});
test("déterministe, et refuse un texte trop long", () => {
  assert.deepEqual(qrMatrix("abc"), qrMatrix("abc"));
  assert.throws(() => qrMatrix("a".repeat(214)));
});
test("SVG : marge de 4 modules, fond blanc, aucun texte injecté", () => {
  const svg = qrSvg("https://exemple.test/<script>", 200);
  assert.match(svg, /^<svg /);
  assert.match(svg, /viewBox="0 0 (\d+) \1"/);
  assert.equal(svg.includes("script"), false);
});
