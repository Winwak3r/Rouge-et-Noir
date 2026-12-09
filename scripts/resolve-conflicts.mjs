// Résout les conflits de fusion Git (<<<<<<< / ======= / >>>>>>>) dans tout le projet, en gardant UN seul côté de chaque conflit.
//   node scripts/resolve-conflicts.mjs          -> garde TON travail local (côté « HEAD », au-dessus de =======)  [par défaut]
//   node scripts/resolve-conflicts.mjs theirs   -> garde la version venue de GitHub (côté en dessous de =======)
// Les parties de fichier qui ne sont pas en conflit (fusionnées automatiquement) ne sont jamais touchées.
// Le contenu ÉCARTÉ de chaque conflit est affiché, pour que tu voies ce qui n'a pas été gardé.
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const keep = process.argv[2] === "theirs" ? "theirs" : "ours";
const root = process.cwd();
const SKIP = new Set(["node_modules", ".git", ".next", ".vercel", "out"]);
const EXT = /\.(ts|tsx|js|mjs|css|md|json|prisma|yml|yaml|example|sql|toml|txt)$/i;
const CONFLICT = /<<<<<<< [^\r\n]*\r?\n([\s\S]*?)=======\r?\n([\s\S]*?)>>>>>>> [^\r\n]*\r?\n/g;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else if (EXT.test(name) && st.size < 2_000_000) yield p;
  }
}

let files = 0, conflicts = 0;
for (const file of walk(root)) {
  const text = readFileSync(file, "utf8");
  if (!text.includes("<<<<<<< ")) continue;
  let n = 0;
  const fixed = text.replace(CONFLICT, (_m, ours, theirs) => {
    n++;
    const dropped = (keep === "ours" ? theirs : ours).trim();
    console.log(`\n--- ${relative(root, file)} (conflit ${n}) : contenu ÉCARTÉ (${keep === "ours" ? "version GitHub" : "version locale"}) ---\n${dropped || "(vide)"}`);
    return keep === "ours" ? ours : theirs;
  });
  if (n > 0) { writeFileSync(file, fixed, "utf8"); files++; conflicts += n; }
  if (/^(<<<<<<<|=======|>>>>>>>) /m.test(fixed)) console.log(`ATTENTION : des repères de conflit restent dans ${relative(root, file)} (structure inhabituelle) : corrige-les à la main.`);
}
console.log(files === 0 ? "\nAucun conflit trouvé." : `\n${conflicts} conflit(s) résolu(s) dans ${files} fichier(s), en gardant ${keep === "ours" ? "ton travail local" : "la version GitHub"}.`);
