// Génère le hash PBKDF2 d'un code PIN, à mettre dans PIN_HASH.
// Usage : node scripts/generer-pin.mjs 1234
// Le code PIN lui-même n'est jamais écrit dans le dépôt.
// Copiez la valeur affichée dans la variable d'environnement PIN_HASH
// (Vercel > Settings > Environment Variables, ou .env.local).

import { randomBytes, pbkdf2Sync } from "node:crypto";

const pin = process.argv[2];
if (!pin || !/^[0-9]{4,8}$/.test(pin)) {
  console.error(
    "Usage : node scripts/generer-pin.mjs <code PIN de 4 à 8 chiffres>",
  );
  process.exit(1);
}

const sel = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(pin, sel, 100000, 32, "sha256").toString("hex");
console.log(`PIN_HASH=${sel}:100000:${hash}`);
console.log(
  "Copiez cette valeur dans la variable d'environnement PIN_HASH. Ne la partagez jamais.",
);
