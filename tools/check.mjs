// Vérifie la liste avant mise en ligne : un fichier cassé ne doit jamais être déployé.
import { readFileSync } from 'node:fs';

const d = JSON.parse(readFileSync(new URL('../data/catalogue.json', import.meta.url), 'utf8'));
const fail = (m) => {
  console.error('catalogue.json : ' + m);
  process.exit(1);
};
if (d.schema !== 1) fail('schema doit valoir 1');
for (const key of ['importance', 'titles', 'intrigues']) {
  if (!Array.isArray(d[key])) fail(key + ' manquant');
  const ids = d[key].map((x) => x.id);
  if (new Set(ids).size !== ids.length) fail('identifiant en double dans ' + key);
}
const known = new Set(d.titles.map((t) => t.id));
for (const s of d.intrigues) for (const e of s.elements) if (!known.has(e.titleId)) fail(`« ${s.name} » cite un titre inconnu : ${e.titleId}`);
console.log(`Liste valide : ${d.titles.length} titres, ${d.intrigues.length} intrigues.`);
