// Écrans : catalogue, intrigues, détail d'une intrigue, fiche d'un titre.

import { data, prefs, setPrefs, watched, toggleWatched } from './store.js';
import { html, icon, wavy, openSheet, haptic, sheetCount, el } from './ui.js';
import { scheme, isDark } from './theme.js';

export const TYPES = { film: 'Film', serie: 'Série', special: 'Spécial', animation: 'Animation' };
const GROUPS = { saga: 'Sagas', importance: 'Importance', annee: 'Année' };
// Une saga regroupe des phases : un titre rejoint la sienne d'après son numéro de phase.
const SAGAS = [
  { key: 'infini', short: 'Infini', label: 'Saga de l’Infini', has: (p) => p >= 1 && p <= 3 },
  { key: 'multivers', short: 'Multivers', label: 'Saga du Multivers', has: (p) => p >= 4 && p <= 6 },
  { key: 'mutants', short: 'Mutants', label: 'Saga des Mutants', has: (p) => p >= 7 },
];
/** Emplacement réservé : l'auteur crée et remplit lui-même cette intrigue. */
export const DOOMSDAY = { id: 'quoi-voir-pour-comprendre-doomsday', name: 'Quoi voir pour comprendre Doomsday' };
const featuredFirst = (list) => [...list].sort((a, b) => (b.id === DOOMSDAY.id) - (a.id === DOOMSDAY.id));
const listMode = () => (GROUPS[prefs.view] ? prefs.view : 'saga');

const dateFmt = new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'long', year: 'numeric' });
const parseDate = (s) => (s ? new Date(s + 'T12:00:00') : null);
export const byDate = (a, b) => (a.date || '9999').localeCompare(b.date || '9999');
const isUpcoming = (t) => parseDate(t.date) > new Date();
const year = (t) => (t.date ? t.date.slice(0, 4) : '—');
const meta = (t) => [TYPES[t.type] || t.type, year(t), t.phase ? 'Phase ' + t.phase : ''].filter(Boolean).join(' · ');
export const titleById = (id) => data().titles.find((t) => t.id === id);
const linksOf = (id) =>
  data().intrigues.flatMap((s) => s.elements.filter((e) => e.titleId === id).map((e) => ({ intrigue: s, element: e })));

const levelIndex = (id) => data().importance.findIndex((l) => l.id === id);
const levelLabel = (id) => data().importance[levelIndex(id)]?.label ?? 'Non classé';
const isTop = (element) => levelIndex(element.importance) === 0;

/** Variables CSS d'une couleur d'intrigue. */
export const tone = (hue) => {
  const c = scheme(Number(hue) || 0, isDark);
  return `--c:${c.primary};--on-c:${c['on-primary']};--cc:${c['primary-container']};--on-cc:${c['on-primary-container']}`;
};

/* ---------- Anti-spoiler ----------
   Le texte masqué n'est pas placé dans la page : rien ne fuit avant le toucher. */
const revealed = new Set();

function spoilerText(key) {
  const [kind, a, b] = key.split(':');
  if (kind === 'note') return titleById(a)?.note;
  return data().intrigues.find((s) => s.id === a)?.elements.find((e) => e.titleId === b)?.what;
}
const spoiler = (key) =>
  revealed.has(key)
    ? html`<p class="spoiler-open">${spoilerText(key)}</p>`
    : html`<button class="spoiler ripple" data-act="reveal" data-id="${key}">${icon('eye')}<span><b>Attention, spoiler</b>Toucher pour afficher</span></button>`;
const whatKey = (intrigue, element) => `what:${intrigue.id}:${element.titleId}`;

export function reveal(key, button) {
  revealed.add(key);
  button.replaceWith(el(spoiler(key)));
}

/* ---------- Catalogue ---------- */
export const search = { q: '' };

function filtered() {
  const d = data();
  const selected = d.intrigues.filter((s) => prefs.intrigues.includes(s.id));
  const q = search.q.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const plain = (s) => s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const advancing = selected.length
    ? new Set(selected.flatMap((s) => s.elements.filter((e) => !prefs.keyOnly || isTop(e)).map((e) => e.titleId)))
    : null;
  return d.titles
    .filter((t) => (!prefs.types.length || prefs.types.includes(t.type)) && (!advancing || advancing.has(t.id)) &&
      (!prefs.unseenOnly || !watched.has(t.id)) && (!q || plain(t.title).includes(q)))
    .sort(byDate);
}

function groups(titles) {
  const d = data();
  const mode = listMode();
  if (mode === 'importance') {
    const out = d[mode].map((level) => ({ key: level.id, label: level.label, sub: level.description, items: titles.filter((t) => t[mode] === level.id) }));
    out.push({ key: 'none', label: 'Non classé', items: titles.filter((t) => !d[mode].some((l) => l.id === t[mode])) });
    return out.filter((g) => g.items.length);
  }
  const map = new Map();
  for (const t of titles) {
    if (!map.has(year(t))) map.set(year(t), []);
    map.get(year(t)).push(t);
  }
  return [...map].map(([key, items]) => ({ key, label: key, items }));
}

export function titleItem(t, { badge = true, notes = [], compact = false } = {}) {
  const level = data().importance.findIndex((l) => l.id === t.importance);
  const seen = watched.has(t.id);
  return html`<li class="item ${seen ? 'seen' : ''} ${compact ? 'compact' : ''}" data-title="${t.id}">
    <div class="item-row">
      <button class="item-main ripple" data-act="open" data-id="${t.id}">
        ${compact ? '' : html`<span class="shape lvl${Math.min(level < 0 ? 3 : level, 3)}">${icon(t.type)}</span>`}
        <span class="item-text">
          <span class="item-title">${t.title}</span>
          <span class="item-meta">${compact ? `${year(t)} · ${TYPES[t.type] || t.type}` : meta(t)}${isUpcoming(t) ? html` <span class="badge">À venir</span>` : ''}${
            badge && level === 0 ? html` <span class="badge strong">${data().importance[0].label}</span>` : ''}</span>
        </span>
      </button>
      <button class="check ripple" data-act="watch" data-id="${t.id}" aria-pressed="${String(seen)}" aria-label="Vu : ${t.title}">${icon('check')}</button>
    </div>
    ${notes.map((n) => html`<div class="item-note" style="${tone(n.intrigue.hue)}"><b>${levelLabel(n.element.importance)} · ${n.intrigue.name}</b>${n.element.what ? spoiler(whatKey(n.intrigue, n.element)) : ''}</div>`)}
  </li>`;
}

const seenCount = (items) => items.filter((t) => watched.has(t.id)).length;

/** Liste simple : sagas affichables ou masquables, puis phases repliables, dans l'ordre de sortie.
    Une recherche ouvre tout, pour qu'aucun résultat ne reste caché. */
function sagaMarkup(titles, notes) {
  const searching = search.q.trim() !== '';
  const filtering = titles.length !== data().titles.length;
  const list = (items) => html`<ul class="list">${items.map((t) => titleItem(t, { badge: false, compact: true, notes: notes(t) }))}</ul>`;
  const phase = (number, items) => {
    const open = searching || !prefs.closedPhases.includes(String(number));
    return html`<div class="phase">
      <button class="phase-head ripple" data-act="phase" data-id="${number}" aria-expanded="${String(open)}">
        <span>Phase ${number}</span><span class="count">${seenCount(items)}/${items.length}</span>${icon('down')}
      </button>
      <div class="fold ${open ? '' : 'closed'}" ${open ? '' : html`inert`}><div>${list(items)}</div></div>
    </div>`;
  };
  const sagas = SAGAS.filter((saga) => searching || !prefs.hiddenSagas.includes(saga.key))
    .map((saga) => ({ ...saga, items: titles.filter((t) => saga.has(t.phase)) }))
    .filter((saga) => saga.items.length || !filtering);
  const outside = titles.filter((t) => !SAGAS.some((s) => s.has(t.phase)));

  return html`
    <h3 class="filter-label">Sagas affichées</h3>
    <div class="chips hscroll" data-keep="sagas" role="group" aria-label="Sagas affichées">
      ${SAGAS.map((saga) => {
        const shown = !prefs.hiddenSagas.includes(saga.key);
        return html`<button class="chip ripple" data-act="saga" data-id="${saga.key}" aria-pressed="${String(shown)}">${icon(shown ? 'eye' : 'eyeOff')}${saga.short}</button>`;
      })}
    </div>
    ${sagas.map((saga) => {
      const phases = [...new Set(saga.items.map((t) => t.phase))].sort((a, b) => a - b);
      return html`<section class="group" data-group="${saga.key}">
        <header class="group-head"><h2>${saga.label}</h2>${saga.items.length ? html`<span class="count">${seenCount(saga.items)}/${saga.items.length}</span>` : ''}</header>
        ${saga.items.length ? wavy(seenCount(saga.items) / saga.items.length, 'Progression ' + saga.label) : html`<p class="group-sub">Aucun titre dans cette saga pour l’instant.</p>`}
        ${phases.map((n) => phase(n, saga.items.filter((t) => t.phase === n)))}
      </section>`;
    })}
    ${outside.length ? html`<section class="group"><header class="group-head"><h2>Hors saga</h2></header>${list(outside)}</section>` : ''}
    ${!sagas.length && !outside.length ? html`<p class="empty muted">${filtering ? 'Les résultats sont dans une saga masquée.' : 'Toutes les sagas sont masquées.'}</p>` : ''}`;
}

export function togglePhase(number, button) {
  const closing = button.getAttribute('aria-expanded') === 'true';
  setPrefs({ closedPhases: closing ? [...new Set([...prefs.closedPhases, number])] : prefs.closedPhases.filter((n) => n !== number) });
  button.setAttribute('aria-expanded', String(!closing));
  const fold = button.nextElementSibling;
  fold.classList.toggle('closed', closing);
  fold.inert = closing;
  haptic();
}

function resultsMarkup() {
  const titles = filtered();
  const selected = data().intrigues.filter((s) => prefs.intrigues.includes(s.id));
  const notes = (t) =>
    selected.flatMap((s) => s.elements.filter((e) => e.titleId === t.id && (!prefs.keyOnly || isTop(e))).map((e) => ({ intrigue: s, element: e })));
  if (!titles.length)
    return html`<div class="empty"><span class="shape big">${icon('search')}</span><h2>Rien à afficher</h2>
      <p>Aucun titre ne correspond à ces filtres.</p><button class="btn tonal ripple" data-act="reset">Effacer les filtres</button></div>`;
  if (listMode() === 'saga') return sagaMarkup(titles, notes);
  return html`${groups(titles).map((g) => html`<section class="group" data-group="${g.key}">
      <header class="group-head"><h2>${g.label}</h2><span class="count">${seenCount(g.items)}/${g.items.length}</span></header>
      ${g.sub ? html`<p class="group-sub">${g.sub}</p>` : ''}
      ${wavy(seenCount(g.items) / g.items.length, 'Progression ' + g.label)}
      <ul class="list">${g.items.map((t) => titleItem(t, { badge: listMode() !== 'importance', notes: notes(t) }))}</ul>
    </section>`)}`;
}

export function catalogueView() {
  const d = data();
  const total = d.titles.length;
  const seen = d.titles.filter((t) => watched.has(t.id)).length;
  return html`
    <header class="hero">
      <p class="eyebrow">Guide de visionnage MCU</p>
      <h1>Fil Rouge</h1>
      <div class="hero-row"><p class="hero-sub"><b>${seen}</b> vus sur ${total}</p>
        <button class="btn tonal ripple" data-act="share">${icon('share')}Partager</button></div>
      ${wavy(total ? seen / total : 0, 'Progression totale')}
    </header>
    <div class="searchbar">${icon('search')}<input type="search" id="q" placeholder="Rechercher un titre" value="${search.q}" autocomplete="off" enterkeyhint="search" aria-label="Rechercher un titre"></div>
    <div class="connected" role="group" aria-label="Grouper par">
      ${Object.entries(GROUPS).map(([k, label]) => html`<button class="ripple" data-act="group" data-id="${k}" aria-pressed="${String(listMode() === k)}">${label}</button>`)}
    </div>
    <h3 class="filter-label">Faire avancer l’intrigue</h3>
    <div class="chips hscroll" data-keep="intrigues">
      ${featuredFirst(d.intrigues).map((s) => html`<button class="chip intrigue ripple" style="${tone(s.hue)}" data-act="intrigue-filter" data-id="${s.id}" aria-pressed="${String(prefs.intrigues.includes(s.id))}"><i class="dot"></i>${s.name}</button>`)}
    </div>
    <div class="chips hscroll" data-keep="types">
      ${prefs.intrigues.length ? html`<button class="chip ripple" data-act="key-only" aria-pressed="${String(prefs.keyOnly)}">${icon('special')}${d.importance[0]?.label} seulement</button>` : ''}
      <button class="chip ripple" data-act="unseen" aria-pressed="${String(prefs.unseenOnly)}">Pas encore vus</button>
      ${Object.entries(TYPES).map(([k, label]) => html`<button class="chip ripple" data-act="type" data-id="${k}" aria-pressed="${String(prefs.types.includes(k))}">${label}</button>`)}
    </div>
    <div id="results">${resultsMarkup()}</div>`;
}

export const updateResults = (root) => (root.querySelector('#results').innerHTML = String(resultsMarkup()));

/* ---------- Intrigues ---------- */
function progress(s) {
  const ids = s.elements.map((e) => e.titleId).filter(titleById);
  const seen = ids.filter((id) => watched.has(id)).length;
  return { total: ids.length, seen, ratio: ids.length ? seen / ids.length : 0 };
}

export function intriguesView() {
  const list = featuredFirst(data().intrigues);
  const reserved = prefs.editor && !list.some((s) => s.id === DOOMSDAY.id);
  return html`
    <header class="hero compact"><h1>Intrigues</h1><p class="hero-sub">Suivez un fil, sans tout revoir.</p></header>
    ${list.length || reserved ? html`<div class="cards">
      ${reserved ? html`<button class="slot ripple" data-act="new-doomsday">${icon('plus')}<b>${DOOMSDAY.name}</b><span>Emplacement réservé : touchez pour créer cette intrigue.</span></button>` : ''}
      ${list.map((s) => {
        const p = progress(s);
        const featured = s.id === DOOMSDAY.id;
        return html`<a class="card ripple ${featured ? 'featured' : ''}" href="#/intrigue/${s.id}" style="${tone(s.hue)}" data-card="${s.id}">
          <span class="blob"></span>
          ${featured ? html`<span class="kicker">${icon('special')}À la une</span>` : ''}
          <h2>${s.name}</h2>
          <p>${s.description}</p>
          <span class="card-meta">${p.total} titres · ${p.seen} vus</span>
          ${wavy(p.ratio, 'Progression ' + s.name)}
        </a>`;
      })}</div>` : html`<div class="empty"><span class="shape big">${icon('thread')}</span><h2>Aucune intrigue</h2></div>`}`;
}

export function intrigueView(id) {
  const s = data().intrigues.find((x) => x.id === id);
  if (!s) return html`<div class="empty"><h2>Intrigue introuvable</h2><a class="btn tonal ripple" href="#/intrigues">Retour aux intrigues</a></div>`;
  const elements = s.elements.map((e) => ({ ...e, title: titleById(e.titleId) })).filter((e) => e.title).sort((a, b) => byDate(a.title, b.title));
  const p = progress(s);
  const next = elements.find((e) => !watched.has(e.titleId) && !isUpcoming(e.title));
  return html`<div style="${tone(s.hue)}">
    <div class="topbar"><a class="icon-btn ripple" href="#/intrigues" aria-label="Retour">${icon('back')}</a><span>Intrigue</span>
      ${prefs.editor ? html`<button class="icon-btn ripple" data-act="edit-intrigue" data-id="${s.id}" aria-label="Modifier l’intrigue">${icon('edit')}</button>` : ''}</div>
    <header class="card banner" data-card="${s.id}"><span class="blob"></span><h1>${s.name}</h1><p>${s.description}</p>
      <span class="card-meta">${p.seen} vus sur ${p.total}</span>${wavy(p.ratio, 'Progression')}</header>
    ${next ? html`<button class="next ripple" data-act="open" data-id="${next.titleId}"><small>Prochain à voir</small><b>${next.title.title}</b></button>` : ''}
    <ol class="timeline">${elements.map((e) => html`
      <li class="lv${Math.min(3, Math.max(0, levelIndex(e.importance)))} ${watched.has(e.titleId) ? 'seen' : ''}">
        <span class="node" aria-hidden="true"></span>
        <div class="tl-card">
          <div class="item-row">
            <button class="item-main ripple" data-act="open" data-id="${e.titleId}">
              <span class="item-text"><span class="role">${levelLabel(e.importance)}</span>
                <span class="item-title">${e.title.title}</span>
                <span class="item-meta">${meta(e.title)}${isUpcoming(e.title) ? html` <span class="badge">À venir</span>` : ''}</span></span>
            </button>
            <button class="check ripple" data-act="watch" data-id="${e.titleId}" aria-pressed="${String(watched.has(e.titleId))}" aria-label="Vu : ${e.title.title}">${icon('check')}</button>
          </div>
          ${e.what ? html`<div class="what">${spoiler(whatKey(s, e))}</div>` : ''}
        </div></li>`)}
    </ol></div>`;
}

/* ---------- Fiche d'un titre ---------- */
function detailMarkup(id) {
  const t = titleById(id);
  if (!t) return html`<p class="empty">Ce titre n’existe plus.</p>`;
  const d = data();
  const imp = d.importance.find((l) => l.id === t.importance);
  const links = linksOf(id);
  const date = parseDate(t.date);
  return html`
    <div class="detail-head"><span class="shape big lvl${Math.max(0, Math.min(3, d.importance.indexOf(imp)))}">${icon(t.type)}</span>
      <h2>${t.title}</h2>
      <p>${meta(t)}<br>${date ? (date > new Date() ? 'Prévu le ' : 'Sorti le ') + dateFmt.format(date) : 'Date inconnue'}</p></div>
    <dl class="facts">
      <div><dt>Importance</dt><dd>${imp?.label || 'Non classé'}</dd></div>
    </dl>
    ${t.note ? html`<div class="note"><b>Commentaire</b>${spoiler('note:' + id)}</div>` : ''}
    <h3 class="filter-label">Fait avancer</h3>
    ${links.length ? links.map(({ intrigue, element }) => html`<div class="link" style="${tone(intrigue.hue)}">
        <a class="link-head ripple" data-act="goto" href="#/intrigue/${intrigue.id}"><span class="role">${levelLabel(element.importance)}</span><b>${intrigue.name}</b></a>
        ${element.what ? spoiler(whatKey(intrigue, element)) : ''}</div>`)
      : html`<p class="muted">Aucune intrigue pour l’instant.</p>`}
    <div class="sheet-actions">
      <button class="btn ${watched.has(id) ? 'tonal' : 'filled'} big ripple" data-act="watch" data-id="${id}" aria-pressed="${String(watched.has(id))}">${icon('check')}${watched.has(id) ? 'Vu' : 'Marquer comme vu'}</button>
      ${prefs.editor ? html`<div class="row">
        <button class="btn outlined ripple" data-act="edit-title" data-id="${id}">${icon('edit')}Modifier</button>
        <button class="btn outlined danger-text ripple" data-act="delete-title" data-id="${id}">${icon('trash')}Supprimer</button></div>` : ''}
    </div>`;
}

export let openDetailSheet = null;
export function openDetail(id) {
  openDetailSheet = openSheet({ label: titleById(id)?.title || 'Titre', render: () => detailMarkup(id) });
}
export const refreshDetail = () => sheetCount() && openDetailSheet?.node.isConnected && openDetailSheet.update();

export function watch(id) {
  const on = toggleWatched(id);
  haptic(on ? 14 : 6);
  return on;
}

