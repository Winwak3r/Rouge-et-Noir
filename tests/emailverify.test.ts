import { test } from "node:test";
import assert from "node:assert/strict";
import { buildConfirmationMail, VERIFY_TTL_MS, MAX_SENDS_PER_HOUR } from "../src/lib/emailVerify.ts";
import { USER_ACTIONS, userActionError } from "../src/lib/adminRules.ts";
import { generateToken, hashToken, tokenState } from "../src/lib/resetToken.ts";

test("e-mail de confirmation : lien, durée, rappel de vérifier les spams", () => {
  const m = buildConfirmationMail("Kévin", "https://exemple.test/confirmer-email?token=abc");
  assert.match(m.subject, /confirme ton adresse/);
  assert.ok(m.text.includes("Bonjour Kévin"));
  assert.ok(m.text.includes("https://exemple.test/confirmer-email?token=abc"));
  assert.match(m.text, /48 heures/);
  assert.match(m.text, /indésirables \(spam\)/);
  assert.equal(VERIFY_TTL_MS, 48 * 3600 * 1000);
  assert.equal(MAX_SENDS_PER_HOUR, 3);
});
test("jeton de confirmation : seul le hash est stocké, usage unique, expiration", () => {
  const { token, hash } = generateToken();
  assert.equal(hashToken(token), hash);
  assert.notEqual(token, hash);
  const now = new Date();
  assert.equal(tokenState({ expiresAt: new Date(now.getTime() + 1000), usedAt: null }, now), "ok");
  assert.equal(tokenState({ expiresAt: new Date(now.getTime() + 1000), usedAt: now }, now), "used");
  assert.equal(tokenState({ expiresAt: new Date(now.getTime() - 1000), usedAt: null }, now), "expired");
});
test("administration : confirmer une adresse à la main est une action reconnue (pas sur son propre compte)", () => {
  assert.ok(USER_ACTIONS.includes("verify"));
  assert.equal(userActionError("a1", { id: "u2", role: "PARTICIPANT" }, "verify"), null);
  assert.ok(userActionError("a1", { id: "a1", role: "ADMIN" }, "verify"));
});
