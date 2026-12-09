import { test } from "node:test";
import assert from "node:assert/strict";
import { sniffImageType, initials, hueOf, avatarUrl, MAX_AVATAR_BYTES } from "../src/lib/avatar.ts";

test("format réel reconnu d'après les premiers octets", () => {
  assert.equal(sniffImageType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0])), "image/jpeg");
  assert.equal(sniffImageType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), "image/png");
  assert.equal(sniffImageType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50])), "image/webp");
});
test("refusé : SVG, GIF, texte, vide, WAV (RIFF sans WEBP)", () => {
  const txt = (s: string) => new TextEncoder().encode(s);
  assert.equal(sniffImageType(txt("<svg xmlns='http://www.w3.org/2000/svg'></svg>")), null);
  assert.equal(sniffImageType(txt("GIF89a....")), null);
  assert.equal(sniffImageType(txt("<script>alert(1)</script>")), null);
  assert.equal(sniffImageType(new Uint8Array()), null);
  assert.equal(sniffImageType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45])), null);
});
test("initiales et teinte", () => {
  assert.equal(initials("ada"), "A");
  assert.equal(initials("Jean-Luc"), "JL");
  assert.equal(initials("  "), "?");
  assert.equal(hueOf("ada"), hueOf("ada"));
  assert.ok(hueOf("ada") >= 0 && hueOf("ada") < 360);
});
test("adresse de l'image : versionnée pour renouveler le cache", () => {
  assert.equal(avatarUrl("u1", 1700000000000), "/api/avatar/u1?v=1700000000000");
  assert.ok(MAX_AVATAR_BYTES >= 100_000);
});

import { standingsKey, standingsSeenCookie } from "../src/lib/standingsKey.ts";
test("version du classement : stable si rien ne change, nouvelle dès qu'un total ou la manche change", () => {
  const a = [{ userId: "u1", totalPoints: 10 }, { userId: "u2", totalPoints: 7 }];
  const same = [{ userId: "u2", totalPoints: 7 }, { userId: "u1", totalPoints: 10 }];            // autre ordre : même classement
  assert.equal(standingsKey(2026, 5, a), standingsKey(2026, 5, same));
  assert.notEqual(standingsKey(2026, 5, a), standingsKey(2026, 5, [{ userId: "u1", totalPoints: 12 }, { userId: "u2", totalPoints: 7 }])); // nouveau résultat
  assert.notEqual(standingsKey(2026, 5, a), standingsKey(2026, 6, a));                           // nouvelle manche
  assert.notEqual(standingsKey(2026, 5, a), standingsKey(2027, 5, a));
  assert.match(standingsKey(2026, null, []), /^2026-0-/);
  assert.match(standingsKey(2026, 5, a), /^[A-Za-z0-9-]+$/);                                      // valeur sûre pour un cookie
});
test("cookie propre à chaque joueur", () => {
  assert.notEqual(standingsSeenCookie("a"), standingsSeenCookie("b"));
  assert.equal(standingsSeenCookie(), "standings_seen_anon");
});
