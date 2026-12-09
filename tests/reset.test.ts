import { test } from "node:test";
import assert from "node:assert/strict";
import { generateToken, hashToken, tokenState, RESET_TTL_MS } from "../src/lib/resetToken.ts";
import { isValidEmail } from "../src/lib/signup.ts";

test("jeton : aléatoire, hash stable, le jeton brut n'est jamais le hash", () => {
  const a = generateToken(), b = generateToken();
  assert.notEqual(a.token, b.token);
  assert.ok(a.token.length >= 43);
  assert.equal(hashToken(a.token), a.hash);
  assert.notEqual(a.token, a.hash);
  assert.match(a.token, /^[A-Za-z0-9_-]+$/); // utilisable tel quel dans une URL
});
test("états d'un jeton : valide, expiré, déjà utilisé, inconnu", () => {
  const now = new Date("2030-01-01T12:00:00Z");
  const ok = { expiresAt: new Date(now.getTime() + RESET_TTL_MS), usedAt: null };
  assert.equal(tokenState(ok, now), "ok");
  assert.equal(tokenState({ ...ok, expiresAt: new Date(now.getTime() - 1) }, now), "expired");
  assert.equal(tokenState({ ...ok, expiresAt: now }, now), "expired");
  assert.equal(tokenState({ ...ok, usedAt: now }, now), "used");
  assert.equal(tokenState(null, now), "missing");
});
test("validation d'e-mail", () => {
  assert.equal(isValidEmail("a@b.fr"), true);
  assert.equal(isValidEmail("pas-un-mail"), false);
});

import { mailMode } from "../src/lib/mail.ts";
test("choix du service d'e-mail", () => {
  assert.equal(mailMode({ SMTP_HOST: "h", SMTP_USER: "u", SMTP_PASS: "p", NODE_ENV: "production" }), "smtp");
  assert.equal(mailMode({ SMTP_HOST: "h", SMTP_USER: "u", RESEND_API_KEY: "k", MAIL_FROM: "x", NODE_ENV: "production" }), "resend"); // SMTP incomplet
  assert.equal(mailMode({ NODE_ENV: "development" }), "dev");
  assert.equal(mailMode({ NODE_ENV: "production" }), "none");
});
