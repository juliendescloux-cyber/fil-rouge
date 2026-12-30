// Assemblage : navigation, réglages, actions.

import * as store from './store.js';
import { html, icon, snackbar, openSheet, closeAll, dismiss, loader, haptic, reducedMotion } from './ui.js';
import { initTheme, initMotion, setTheme, setBarColor, scheme, isDark, sunTimes, guessCoords, PALETTES } from './theme.js';
import * as views from './views.js';
import * as editor from './editor.js';
import * as pwa from './pwa.js';
import { VERSION } from './version.js';

const { prefs, setPrefs } = store;
const main = document.getElementById('main');
const nav = document.getElementById('nav');
const banner = document.getElementById('banner');
const fabHost = document.getElementById('fab');

const route = () => {
  const [, name = 'catalogue', id] = location.hash.split('/');
  return { name: ['catalogue', 'intrigues', 'intrigue', 'reglages'].includes(name) ? name : 'catalogue', id };
};

/* ---------- Réglages ---------- */
const time = new Intl.DateTimeFormat('fr', { hour: '2-digit', minute: '2-digit' });

function sunLine() {
  const [lat, lon] = prefs.coords || guessCoords();
  const s = sunTimes(new Date(), lat, lon);
  if (s.polar) return 'Pas de lever ni de coucher aujourd’hui à cette latitude.';
  return `Clair de ${time.format(s.sunrise)} à ${time.format(s.sunset)} ${prefs.coords ? '(votre position)' : '(estimation d’après le fuseau horaire)'}.`;
}

function installBlock() {
  if (pwa.standalone()) return html`<p class="muted">Application installée.</p>`;
  if (pwa.canPrompt()) return html`<button class="btn filled big ripple" data-act="install">${icon('install')}Installer l’application</button>`;
  if (pwa.isIOS()) return html`<p>Dans Safari : touchez ${icon('share')} <b>Partager</b>, puis <b>Sur l’écran d’accueil</b>.</p>`;
  return html`<p>Dans le menu du navigateur, choisissez <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.</p>`;
}

function settingsView() {
  const gh = store.github();
  const modes = [['system', 'phone', 'Système'], ['light', 'sun', 'Clair'], ['dark', 'moon', 'Sombre'], ['sun', 'sun', 'Soleil']];
  return html`
    <header class="hero compact"><h1>Réglages</h1></header>
    <section class="panel"><h2>Apparence</h2>
      <div class="connected" role="group" aria-label="Thème">
        ${modes.map(([k, i, label]) => html`<button class="ripple" data-act="mode" data-id="${k}" aria-pressed="${String(prefs.mode === k)}">${label}</button>`)}
      </div>
      ${prefs.mode === 'sun' ? html`<p class="muted">${sunLine()}</p><button class="btn tonal ripple" data-act="locate">Utiliser ma position</button>` : ''}
      ${prefs.mode === 'system' ? html`<p class="muted">Suit le mode clair ou sombre du téléphone.</p>` : ''}
      <div class="swatches" role="radiogroup" aria-label="Couleur">
        ${PALETTES.map((p) => html`<button type="button" role="radio" class="swatch" style="${views.tone(p.hue)}" data-act="hue" data-id="${p.hue}" aria-checked="${String(prefs.hue === p.hue)}" aria-label="${p.label}">${icon('check')}</button>`)}
      </div>
    </section>
    <section class="panel"><h2>Installation</h2>${installBlock()}</section>
    <section class="panel"><h2>Partager</h2>
      <p class="muted">Envoie le lien, avec la marche à suivre pour installer l’application.</p>
      <button class="btn filled big ripple" data-act="share">${icon('share')}Envoyer le lien</button>
    </section>
    <section class="panel"><h2>Mises à jour</h2>
      <p class="muted">Version ${VERSION.startsWith('__') ? 'de développement' : VERSION}. L’application et la liste se mettent à jour toutes seules.</p>
      <button class="btn tonal ripple" data-act="update">${icon('refresh')}Rechercher maintenant</button>
    </section>
    <section class="panel"><h2>Espace éditeur</h2>
      <label class="switch-row"><span>Mode éditeur<small>Réservé à l’auteur de la liste</small></span><input type="checkbox" role="switch" id="editor-switch" ${prefs.editor ? html`checked` : ''}></label>
      ${prefs.editor ? html`
        <div class="row wrap">
          <button class="btn tonal ripple" data-act="levels">Niveaux d’importance</button>
        </div>
        <form id="gh" autocomplete="off">
          <label class="field"><span>Compte GitHub</span><input name="owner" value="${gh.owner}" autocapitalize="none" spellcheck="false"></label>
          <label class="field"><span>Dépôt</span><input name="repo" value="${gh.repo}" autocapitalize="none" spellcheck="false"></label>
          <label class="field"><span>Branche</span><input name="branch" value="${gh.branch}" autocapitalize="none" spellcheck="false"></label>
          <label class="field"><span>Jeton d’accès (reste sur cet appareil)</span><input name="token" type="password" value="${gh.token}" autocomplete="off"></label>
          <button class="btn outlined ripple" type="submit">Enregistrer la connexion</button>
        </form>
        <div class="row wrap">
          <button class="btn text ripple" data-act="export">Exporter la liste</button>
          <label class="btn text ripple">Importer<input type="file" id="import" accept="application/json,.json" hidden></label>
          ${store.hasDraft() ? html`<button class="btn text danger-text ripple" data-act="discard">Supprimer le brouillon</button>` : ''}
        </div>` : ''}
    </section>
    <p class="legal">Guide non officiel, sans lien avec Marvel ou Disney. Dates de sortie américaines.</p>`;
}

/* ---------- Rendu ---------- */
let lastRoute = '';
const scrollMemory = new Map();

function render({ animate = false } = {}) {
  const r = route();
  const key = r.name + (r.id || '');
  const sameScreen = key === lastRoute;
  const paint = () => {
    const rails = [...main.querySelectorAll('[data-keep]')].map((n) => [n.dataset.keep, n.scrollLeft]);
    const focused = document.activeElement?.closest('#main') ? document.activeElement : null;
    const focusKey = focused && (focused.id ? '#' + focused.id : focused.dataset.act ? `[data-act="${focused.dataset.act}"]${focused.dataset.id ? `[data-id="${CSS.escape(focused.dataset.id)}"]` : ''}` : null);
    if (!store.hasData()) main.innerHTML = String(html`<div class="empty">${loader()}<p>Chargement de la liste…</p></div>`);
    else {
      const view = { catalogue: views.catalogueView, intrigues: views.intriguesView, intrigue: () => views.intrigueView(r.id), reglages: settingsView }[r.name];
      main.innerHTML = String(view());
    }
    for (const [name, left] of rails) {
      const rail = main.querySelector(`[data-keep="${name}"]`);
      if (rail) rail.scrollLeft = left;
    }
    if (focusKey && sameScreen) main.querySelector(focusKey)?.focus({ preventScroll: true });
    if (!sameScreen) window.scrollTo(0, scrollMemory.get(key) || 0);
    renderChrome(r);
    lastRoute = key;
  };
  if (!sameScreen && lastRoute) scrollMemory.set(lastRoute, window.scrollY);
  if (animate && document.startViewTransition && !reducedMotion() && !document.hidden) {
    document.documentElement.dataset.vt = sameScreen ? 'list' : 'screen';
    if (sameScreen) nameItems(true);
    const transition = document.startViewTransition(() => {
      paint();
      if (sameScreen) nameItems(true);
    });
    transition.finished.finally(() => nameItems(false));
  } else paint();
}

// Les éléments visibles glissent vers leur nouvelle place lors d'un regroupement.
function nameItems(on) {
  const seen = new Set();
  for (const item of main.querySelectorAll('.item')) {
    const box = item.getBoundingClientRect();
    const visible = on && !item.closest('.fold.closed') && box.bottom > 0 && box.top < innerHeight && !seen.has(item.dataset.title) && seen.size < 14;
    item.style.viewTransitionName = visible ? 'item-' + item.dataset.title : '';
    if (visible) seen.add(item.dataset.title);
  }
}

function renderChrome(r) {
  const current = r.name === 'intrigue' ? 'intrigues' : r.name;
  for (const a of nav.querySelectorAll('a')) {
    const active = a.dataset.nav === current;
    active ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  }
  banner.innerHTML = store.hasDraft() && prefs.editor
    ? String(html`<span>Brouillon non publié</span><button class="btn filled ripple" data-act="publish">${icon('upload')}Publier</button>`)
    : '';
  banner.hidden = !banner.innerHTML;
  const showFab = prefs.editor && (r.name === 'catalogue' || r.name === 'intrigues');
  const open = fabHost.classList.contains('open');
  fabHost.innerHTML = showFab
    ? String(html`
      <div class="fab-menu" ${open ? '' : html`inert`}>
        <button class="fab-item ripple" data-act="new-intrigue">${icon('thread')}Intrigue</button>
        <button class="fab-item ripple" data-act="new-title">${icon('film')}Film ou série</button>
      </div>
      <button class="fab ripple" data-act="fab" aria-expanded="${String(open)}" aria-label="Ajouter">${icon('plus')}</button>`)
    : '';
  if (!showFab) fabHost.classList.remove('open');
}

/* ---------- Partage ---------- */
const INVITE = 'Fil Rouge : quoi voir dans le MCU, intrigue par intrigue.\nPour l’installer : sur iPhone, ouvre le lien dans Safari puis Partager → « Sur l’écran d’accueil » ; sur Android, ouvre-le dans Chrome puis menu ⋮ → « Installer l’application ».';

async function shareApp() {
  const url = new URL('./', location.href).href;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Fil Rouge', text: INVITE, url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // menu refermé par l'utilisateur
    }
  }
  try {
    await navigator.clipboard.writeText(`${INVITE}\n${url}`);
    snackbar('Lien copié : collez-le dans un message.');
  } catch {
    snackbar('Adresse à envoyer : ' + url, { duration: 10000 });
  }
}

/* ---------- Actions ---------- */
function setFab(open) {
  fabHost.classList.toggle('open', open);
  fabHost.querySelector('.fab')?.setAttribute('aria-expanded', String(open));
  const menu = fabHost.querySelector('.fab-menu');
  if (menu) menu.inert = !open;
}

const toggleIn = (list, value) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const filter = (patch) => {
  setPrefs(patch);
  haptic();
  render({ animate: true });
};

const actions = {
  open: (id) => views.openDetail(id),
  watch: (id, button) => {
    const on = views.watch(id);
    button.classList.add('pop');
    button.setAttribute('aria-pressed', String(on));
    // Laisse la métamorphose du bouton se jouer avant de redessiner.
    setTimeout(() => {
      render();
      views.refreshDetail();
    }, reducedMotion() ? 0 : 240);
  },
  reveal: (id, button) => views.reveal(id, button),
  phase: (id, button) => views.togglePhase(id, button),
  saga: (id) => filter({ hiddenSagas: toggleIn(prefs.hiddenSagas, id) }),
  group: (id) => filter({ view: id }),
  'intrigue-filter': (id) => filter({ intrigues: toggleIn(prefs.intrigues, id) }),
  type: (id) => filter({ types: toggleIn(prefs.types, id) }),
  'key-only': () => filter({ keyOnly: !prefs.keyOnly }),
  unseen: () => filter({ unseenOnly: !prefs.unseenOnly }),
  reset: () => {
    views.search.q = '';
    filter({ types: [], intrigues: [], unseenOnly: false, keyOnly: false });
  },
  mode: (id) => {
    setPrefs({ mode: id });
    setTheme({ mode: id });
    render();
  },
  hue: (id) => {
    setPrefs({ hue: Number(id) });
    setTheme({ hue: Number(id) });
    render();
  },
  locate: () => {
    if (!navigator.geolocation) return snackbar('Position indisponible sur cet appareil.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Arrondi à environ 10 km : suffisant pour le soleil, et la position reste sur l'appareil.
        const rounded = [Math.round(coords.latitude * 10) / 10, Math.round(coords.longitude * 10) / 10];
        setPrefs({ coords: rounded });
        setTheme({ coords: rounded });
        render();
      },
      () => snackbar('Position refusée : l’estimation reste utilisée.'),
      { timeout: 10000, maximumAge: 86400000 },
    );
  },
  install: () => pwa.promptInstall(),
  share: shareApp,
  update: async () => {
    try {
      const [app, list] = await Promise.all([pwa.checkForUpdate(), store.refresh()]);
      if (!app && !list) snackbar('Tout est à jour.');
    } catch {
      snackbar('Impossible de vérifier : pas de connexion ?');
    }
  },
  fab: () => setFab(!fabHost.classList.contains('open')),
  'new-title': () => (setFab(false), editor.editTitle()),
  'new-intrigue': () => (setFab(false), editor.editIntrigue()),
  'new-doomsday': () => editor.editIntrigue(null, views.DOOMSDAY),
  'edit-title': (id) => editor.editTitle(id),
  'delete-title': (id) => editor.deleteTitle(id, 1),
  'edit-intrigue': (id) => editor.editIntrigue(id),
  levels: () => editor.editLevels(),
  publish: () => editor.publishDraft(),
  discard: () => editor.dropDraft(),
  export: () => {
    const url = URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'catalogue.json' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

document.addEventListener('click', async (event) => {
  const target = event.target.closest('[data-act]');
  if (fabHost.classList.contains('open') && !event.target.closest('#fab')) setFab(false);
  if (!target) return;
  const { act, id } = target.dataset;
  if (act === 'goto') {
    // Lien à l'intérieur d'une fiche : fermer la feuille avant de changer d'écran.
    event.preventDefault();
    const href = target.getAttribute('href');
    await closeAll();
    location.hash = href;
    return;
  }
  actions[act]?.(id, target);
});

main.addEventListener('input', (e) => {
  if (e.target.id !== 'q') return;
  views.search.q = e.target.value;
  views.updateResults(main);
});
main.addEventListener('change', async (e) => {
  if (e.target.id === 'editor-switch') {
    setPrefs({ editor: e.target.checked });
    render();
  }
  if (e.target.id === 'import' && e.target.files[0]) {
    try {
      store.importJSON(await e.target.files[0].text());
      snackbar('Liste importée dans le brouillon');
    } catch (error) {
      snackbar('Import impossible : ' + error.message);
    }
  }
});
main.addEventListener('submit', (e) => {
  if (e.target.id !== 'gh') return;
  e.preventDefault();
  const values = Object.fromEntries([...new FormData(e.target)].map(([k, v]) => [k, v.trim()]));
  snackbar(store.setGithub(values) ? 'Connexion enregistrée' : 'Stockage indisponible');
});

/* La barre d'état suit la couleur du bandeau quand une feuille assombrit l'écran. */
new MutationObserver(() => {
  const locked = document.documentElement.classList.contains('locked');
  const surface = scheme(prefs.hue, isDark).surface;
  const dim = '#' + surface.slice(1).match(/../g).map((c) => Math.round(parseInt(c, 16) * 0.6).toString(16).padStart(2, '0')).join('');
  setBarColor(locked ? dim : surface);
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

addEventListener('hashchange', () => {
  setFab(false);
  render({ animate: true });
});
addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 8), { passive: true });

/* ---------- Démarrage ---------- */
initMotion();
initTheme({ mode: prefs.mode, hue: prefs.hue, coords: prefs.coords }, () => render());
history.scrollRestoration = 'manual';
if (history.state?.depth) history.replaceState(null, '');
render();

store.subscribe((reason) => {
  render({ animate: reason === 'remote' });
  views.refreshDetail();
  if (reason === 'remote') snackbar('La liste vient d’être mise à jour');
});

async function refreshData() {
  try {
    await store.refresh();
  } catch (error) {
    if (!store.hasData()) {
      main.innerHTML = String(html`<div class="empty"><h2>Liste indisponible</h2><p>${error.message}</p><button class="btn filled ripple" data-act="update">Réessayer</button></div>`);
    }
  }
}
refreshData();
document.addEventListener('visibilitychange', () => !document.hidden && refreshData());
addEventListener('online', refreshData);
setInterval(() => !document.hidden && refreshData(), 5 * 60000);

pwa.initPwa(() => route().name === 'reglages' && render());
