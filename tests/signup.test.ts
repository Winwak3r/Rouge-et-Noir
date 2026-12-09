import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSignup, normalizeNickname } from "../src/lib/signup.ts";

const ok = { email: " Ada@Exemple.FR ", nickname: "  Ada   L  ", password: "motdepasse1", confirm: "motdepasse1", consent: true };
test("inscription valide : e-mail en minuscules, pseudo normalisé", () => {
  const r = validateSignup(ok);
  assert.equal(r.ok, true);
  if (r.ok) assert.deepEqual(r.data, { email: "ada@exemple.fr", nickname: "Ada L", password: "motdepasse1" });
});
test("refus : e-mail, pseudo, mot de passe, consentement", () => {
  const e = (o: object) => { const r = validateSignup({ ...ok, ...o }); return r.ok ? {} : r.errors; };
  assert.ok(e({ email: "pas-un-mail" }).email);
  assert.ok(e({ nickname: "ab" }).nickname);
  assert.ok(e({ nickname: "x".repeat(21) }).nickname);
  assert.ok(e({ nickname: "<script>" }).nickname);
  assert.ok(e({ nickname: "Admin" }).nickname);
  assert.ok(e({ password: "court", confirm: "court" }).password);
  assert.ok(e({ password: "a".repeat(73), confirm: "a".repeat(73) }).password);
  assert.ok(e({ confirm: "autrechose1" }).confirm);
  assert.ok(e({ consent: false }).consent);
});
test("pseudos accentués et séparateurs autorisés", () => {
  assert.equal(validateSignup({ ...ok, nickname: "Zoé_Müller-2" }).ok, true);
  assert.equal(normalizeNickname("  a   b "), "a b");
});
