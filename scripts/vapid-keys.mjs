// Génère les clés VAPID des notifications push. À lancer UNE fois : node scripts/vapid-keys.mjs
// Copie les deux lignes affichées dans les variables d'environnement (.env en local, Vercel en production). Ne les partage pas.
import { generateKeyPairSync } from "node:crypto";

const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const jwk = privateKey.export({ format: "jwk" });
const publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]).toString("base64url");
console.log(`VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${jwk.d}`);
console.log("VAPID_SUBJECT=mailto:ton-adresse@exemple.fr   # facultatif : sinon ADMIN_EMAIL est utilisé");
