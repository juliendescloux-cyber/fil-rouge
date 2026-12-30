// Prépare dist/ pour la mise en ligne et injecte la version de l'application.
// La version ne dépend que du code : publier la liste ne force pas une mise à jour de l'app.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const APP = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons'];

const walk = (path) =>
  statSync(path).isDirectory() ? readdirSync(path).sort().flatMap((f) => walk(join(path, f))) : [path];

const hash = createHash('sha256');
for (const file of APP.flatMap((p) => walk(join(root, p)))) {
  const bytes = readFileSync(file);
  hash.update(file.slice(root.length).replaceAll('\\', '/'));
  // Les fins de ligne diffèrent entre Windows et le serveur de déploiement.
  hash.update(file.endsWith('.png') ? bytes : bytes.toString('utf8').replaceAll('\r\n', '\n'));
}
const version = hash.digest('hex').slice(0, 10);

rmSync(out, { recursive: true, force: true });
for (const p of [...APP, 'data']) cpSync(join(root, p), join(out, p), { recursive: true });
for (const p of ['sw.js', 'js/version.js']) {
  const file = join(out, p);
  writeFileSync(file, readFileSync(file, 'utf8').replace("'__VERSION__'", `'${version}'`));
}
console.log('dist/ prêt, version', version);
