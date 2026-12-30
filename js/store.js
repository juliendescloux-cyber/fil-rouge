// Données : version publiée (lecture), brouillon de l'auteur, préférences, publication GitHub.

const DATA_URL = 'data/catalogue.json';
const DATA_PATH = 'data/catalogue.json';

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const prefs = {
  mode: 'system',
  hue: 25,
  coords: null,
  editor: false,
  view: 'saga',
  types: [],
  intrigues: [],
  keyOnly: false,
  unseenOnly: false,
  hiddenSagas: [],
  closedPhases: [],
  ...read('fr.prefs', {}),
};

export function setPrefs(patch) {
  Object.assign(prefs, patch);
  write('fr.prefs', prefs);
}

export const watched = new Set(read('fr.watched', []));
export function toggleWatched(id) {
  watched.has(id) ? watched.delete(id) : watched.add(id);
  write('fr.watched', [...watched]);
  return watched.has(id);
}

// Les anciens rôles (Tournant, Avancée, Indice) deviennent des niveaux d'importance.
const LEGACY = { tournant: 'essentiel', avance: 'important', indice: 'complement' };
function migrate(d) {
  d?.intrigues?.forEach((s) => s.elements?.forEach((e) => {
    if (!('role' in e)) return;
    e.importance ??= LEGACY[e.role];
    delete e.role;
  }));
  return d;
}

let published = migrate(read('fr.catalogue', null));
let draft = read('fr.draft', null);
migrate(draft?.data);
const listeners = new Set();
export const subscribe = (fn) => listeners.add(fn);
const emit = (reason) => listeners.forEach((fn) => fn(reason));

const EMPTY = { schema: 1, updatedAt: '', importance: [], titles: [], intrigues: [] };
export const data = () => draft?.data ?? published ?? EMPTY;
export const hasData = () => Boolean(draft || published);
export const hasDraft = () => Boolean(draft);

/** Rejette un fichier mal formé avant qu'il remplace des données valides. */
export function validate(d) {
  const ids = (list) => Array.isArray(list) && list.every((x) => x && /^[\w-]{1,80}$/.test(x.id));
  if (!d || d.schema !== 1) throw new Error('Format de données non reconnu.');
  if (![d.importance, d.titles, d.intrigues].every(ids)) throw new Error('Listes manquantes ou identifiants invalides.');
  if (!d.titles.every((t) => typeof t.title === 'string')) throw new Error('Un titre est sans nom.');
  if (!d.intrigues.every((s) => typeof s.name === 'string' && Array.isArray(s.elements))) throw new Error('Une intrigue est incomplète.');
  return d;
}

export async function refresh() {
  const response = await fetch(DATA_URL, { cache: 'no-cache' });
  if (!response.ok) throw new Error('Liste indisponible (' + response.status + ').');
  const next = migrate(validate(await response.json()));
  if (published && next.updatedAt === published.updatedAt) return false;
  // Juste après une publication, le site sert encore l'ancien fichier pendant 1 à 2 minutes.
  const pending = read('fr.pending', null);
  if (pending && Date.now() < pending.until && next.updatedAt < pending.updatedAt) return false;
  const first = !published;
  published = next;
  write('fr.catalogue', published);
  write('fr.pending', null);
  emit(first ? 'first' : 'remote');
  return true;
}

/* ---------- Édition (brouillon local jusqu'à publication) ---------- */
export function mutate(fn) {
  const base = draft ? draft.base : (published?.updatedAt ?? '');
  const next = structuredClone(data());
  fn(next);
  draft = { base, data: next };
  if (!write('fr.draft', draft)) throw new Error('Stockage plein : brouillon non enregistré.');
  emit('edit');
}

export function discardDraft() {
  draft = null;
  write('fr.draft', null);
  emit('edit');
}

export function importJSON(text) {
  const next = migrate(validate(JSON.parse(text)));
  mutate((d) => Object.assign(d, next));
}

export const exportJSON = () => JSON.stringify(data(), null, 1) + '\n';

export const newId = (label, list) => {
  const base =
    label.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'element';
  let id = base;
  for (let i = 2; list.some((x) => x.id === id); i++) id = `${base}-${i}`;
  return id;
};

/* ---------- Publication via l'API GitHub ---------- */
export const github = () => {
  const saved = read('fr.github', {});
  // Sur GitHub Pages, le compte et le dépôt se déduisent de l'adresse.
  const pages = location.hostname.endsWith('.github.io');
  return {
    owner: saved.owner || (pages ? location.hostname.split('.')[0] : ''),
    repo: saved.repo || (pages ? location.pathname.split('/')[1] || '' : ''),
    branch: saved.branch || 'main',
    token: saved.token || '',
  };
};
export const setGithub = (cfg) => write('fr.github', cfg);

async function api(cfg, path, options = {}) {
  const response = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}${path}`, {
    ...options,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${cfg.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (response.status === 401) throw new Error('Jeton refusé par GitHub (expiré ou mal copié).');
  if (response.status === 403 || response.status === 404) throw new Error('Dépôt introuvable ou jeton sans droit d’écriture sur son contenu.');
  if (response.status === 409 || response.status === 422) throw new Error('La version en ligne vient de changer. Réessayez.');
  if (!response.ok) throw new Error('GitHub a répondu ' + response.status + '.');
  return response.json();
}

const toBase64 = (text) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const fromBase64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

/** Publie le brouillon. `confirmOverwrite` est appelé si la version en ligne a changé entre-temps. */
export async function publish(confirmOverwrite) {
  const cfg = github();
  if (!cfg.owner || !cfg.repo || !cfg.token) throw new Error('Renseignez d’abord le compte, le dépôt et le jeton.');
  if (!draft) return false;
  const file = await api(cfg, `/contents/${DATA_PATH}?ref=${encodeURIComponent(cfg.branch)}`);
  const remote = JSON.parse(fromBase64(file.content));
  if (draft.base && remote.updatedAt !== draft.base && !(await confirmOverwrite())) return false;
  const sent = draft;
  const next = { ...structuredClone(sent.data), updatedAt: new Date().toISOString() };
  await api(cfg, `/contents/${DATA_PATH}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: 'Mise à jour de la liste depuis l’application',
      content: toBase64(JSON.stringify(next, null, 1) + '\n'),
      sha: file.sha,
      branch: cfg.branch,
    }),
  });
  published = next;
  write('fr.catalogue', published);
  write('fr.pending', { updatedAt: next.updatedAt, until: Date.now() + 15 * 60000 });
  // Une modification faite pendant l'envoi reste en brouillon.
  draft = draft === sent ? null : { base: next.updatedAt, data: draft.data };
  write('fr.draft', draft);
  emit('publish');
  return true;
}
