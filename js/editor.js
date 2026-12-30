// Mode éditeur : créer, modifier, supprimer titres, intrigues et niveaux, puis publier.

import { data, mutate, newId, publish, discardDraft, github } from './store.js';
import { html, icon, openSheet, openPicker, choice, dismiss, confirmDialog, snackbar, loader, el } from './ui.js';
import { TYPES, byDate, titleById, tone } from './views.js';

const HUES = [25, 45, 80, 150, 195, 250, 305, 350];

const levelOptions = () => data().importance.map((l) => [l.id, l.label]);
const field = (label, control) => html`<label class="field"><span>${label}</span>${control}</label>`;

/** Feuille contenant un formulaire : le brouillon de saisie vit dans `state`. */
function formSheet({ label, state, view, bind, save, remove }) {
  const initial = JSON.stringify(state);
  const sheet = openSheet({
    label,
    isDirty: () => JSON.stringify(state) !== initial,
    render: () => html`<h2 class="sheet-title">${label}</h2><form novalidate>${view()}
      <div class="sheet-actions">
        <button type="submit" class="btn filled big ripple">Enregistrer</button>
        ${remove ? html`<button type="button" class="btn text danger-text ripple" data-remove>${icon('trash')}Supprimer</button>` : ''}
      </div></form>`,
    onMount(body) {
      const form = body.querySelector('form');
      bind(form, () => sheet.update());
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const error = save();
          if (error) return snackbar(error);
        } catch (err) {
          return snackbar(err.message);
        }
        await dismiss(1);
        snackbar('Enregistré dans le brouillon');
      });
      form.querySelector('[data-remove]')?.addEventListener('click', remove);
    },
  });
  return sheet;
}

/* ---------- Titres ---------- */
export function editTitle(id) {
  const d = data();
  const current = id ? titleById(id) : null;
  const state = {
    title: current?.title ?? '',
    type: current?.type ?? 'film',
    date: current?.date ?? '',
    phase: current?.phase ?? 6,
    importance: current?.importance ?? d.importance[0]?.id ?? '',
    note: current?.note ?? '',
    links: Object.fromEntries(d.intrigues.map((s) => {
      const e = s.elements.find((x) => x.titleId === id);
      return [s.id, { on: Boolean(e), importance: e?.importance ?? '', what: e?.what ?? '' }];
    })),
  };

  formSheet({
    label: id ? 'Modifier le titre' : 'Nouveau titre',
    state,
    view: () => html`
      ${field('Titre', html`<input name="title" value="${state.title}" required autocomplete="off">`)}
      <div class="row">
        ${field('Type', choice(html`name="type"`, Object.entries(TYPES), state.type, 'Type'))}
        ${field('Phase', html`<input name="phase" type="number" inputmode="numeric" min="1" max="20" value="${state.phase}">`)}
      </div>
      ${field('Date de sortie', html`<input name="date" type="date" value="${state.date}">`)}
      ${field('Importance', choice(html`name="importance"`, levelOptions(), state.importance, 'Importance'))}
      ${field('Votre commentaire', html`<textarea name="note" rows="3">${state.note}</textarea>`)}
      <h3 class="filter-label">Intrigues que ce titre fait avancer</h3>
      ${data().intrigues.map((s) => {
        const l = state.links[s.id];
        return html`<div class="link-edit" style="${tone(s.hue)}">
          <label class="switch-row"><span><i class="dot"></i>${s.name}</span><input type="checkbox" role="switch" data-link="${s.id}" ${l.on ? html`checked` : ''}></label>
          ${l.on ? html`${field('Importance dans cette intrigue', choice(html`data-level="${s.id}"`, levelOptions(), l.importance || state.importance, s.name))}
            ${field('Ce qui fait avancer', html`<textarea data-what="${s.id}" rows="2">${l.what}</textarea>`)}` : ''}
        </div>`;
      })}`,
    bind(form, rerender) {
      form.addEventListener('input', (e) => {
        const t = e.target;
        if (t.name) state[t.name] = t.name === 'phase' ? Number(t.value) || 0 : t.value;
        if (t.dataset.level) state.links[t.dataset.level].importance = t.value;
        if (t.dataset.what) state.links[t.dataset.what].what = t.value;
        if (t.name === 'importance') rerender();
      });
      form.addEventListener('change', (e) => {
        const link = e.target.dataset.link;
        if (!link) return;
        state.links[link].on = e.target.checked;
        rerender();
      });
    },
    save() {
      if (!state.title.trim()) return 'Le titre est obligatoire.';
      mutate((draft) => {
        const key = id ?? newId(state.title, draft.titles);
        const { links, ...fields } = state;
        const item = { id: key, ...fields, title: fields.title.trim() };
        const index = draft.titles.findIndex((t) => t.id === key);
        index < 0 ? draft.titles.push(item) : (draft.titles[index] = item);
        for (const s of draft.intrigues) {
          const link = links[s.id];
          if (!link) continue;
          s.elements = s.elements.filter((x) => x.titleId !== key);
          if (link.on) s.elements.push({ titleId: key, importance: link.importance || fields.importance, what: link.what.trim() });
        }
      });
    },
    remove: id ? () => deleteTitle(id, 2) : null,
  });
}

/** `depth` : nombre de feuilles à fermer (la fiche, et l'éditeur s'il est ouvert). */
export async function deleteTitle(id, depth = 1) {
  const t = titleById(id);
  if (!t || !(await confirmDialog({ title: 'Supprimer ce titre ?', text: `« ${t.title} » sera retiré de la liste et de toutes les intrigues.`, ok: 'Supprimer', danger: true }))) return;
  await dismiss(depth);
  mutate((d) => {
    d.titles = d.titles.filter((x) => x.id !== id);
    d.intrigues.forEach((s) => (s.elements = s.elements.filter((x) => x.titleId !== id)));
  });
  snackbar('Titre supprimé du brouillon');
}

/* ---------- Intrigues ---------- */
export function editIntrigue(id, preset) {
  const current = id ? data().intrigues.find((s) => s.id === id) : null;
  const state = {
    name: current?.name ?? preset?.name ?? '',
    description: current?.description ?? '',
    hue: current?.hue ?? HUES[data().intrigues.length % HUES.length],
    elements: structuredClone(current?.elements ?? []),
  };

  formSheet({
    label: id ? 'Modifier l’intrigue' : 'Nouvelle intrigue',
    state,
    view: () => {
      const rows = state.elements
        .map((e, index) => ({ e, index, t: titleById(e.titleId) }))
        .filter((r) => r.t)
        .sort((a, b) => byDate(a.t, b.t));
      return html`
        ${field('Nom', html`<input name="name" value="${state.name}" required autocomplete="off">`)}
        ${field('Description', html`<textarea name="description" rows="2">${state.description}</textarea>`)}
        <div class="swatches" role="radiogroup" aria-label="Couleur">
          ${HUES.map((h) => html`<button type="button" role="radio" class="swatch" style="${tone(h)}" data-hue="${h}" aria-checked="${String(h === state.hue)}" aria-label="Teinte ${h}">${icon('check')}</button>`)}
        </div>
        <h3 class="filter-label">Éléments qui font avancer l’intrigue (${rows.length})</h3>
        <button type="button" class="btn tonal big ripple add-titles" data-add>${icon('plus')}Ajouter des films et séries</button>
        ${rows.map(({ e, index, t }) => html`<div class="link-edit">
          <div class="switch-row"><b>${t.title}</b><button type="button" class="icon-btn ripple" data-drop="${index}" aria-label="Retirer ${t.title}">${icon('close')}</button></div>
          ${field('Importance dans cette intrigue', choice(html`data-level="${index}"`, levelOptions(), e.importance, t.title))}
          ${field('Ce qui fait avancer', html`<textarea data-what="${index}" rows="2">${e.what}</textarea>`)}
        </div>`)}`;
    },
    bind(form, rerender) {
      form.addEventListener('input', (e) => {
        const t = e.target;
        if (t.name) state[t.name] = t.value;
        if (t.dataset.level) state.elements[t.dataset.level].importance = t.value;
        if (t.dataset.what) state.elements[t.dataset.what].what = t.value;
      });
      form.querySelector('[data-add]').addEventListener('click', async () => {
        const used = new Set(state.elements.map((e) => e.titleId));
        const options = data().titles
          .filter((t) => !used.has(t.id))
          .sort((a, b) => (a.phase || 99) - (b.phase || 99) || byDate(a, b))
          .map((t) => ({ value: t.id, label: t.title, sub: `${t.date?.slice(0, 4) || '—'} · ${TYPES[t.type] || t.type}`, group: t.phase ? 'Phase ' + t.phase : 'Sans phase' }));
        const added = await openPicker({ title: 'Ajouter à l’intrigue', options, multi: true });
        if (!added?.length) return;
        // Chaque titre reprend son importance générale, modifiable ensuite.
        state.elements.push(...added.map((titleId) => ({ titleId, importance: titleById(titleId).importance, what: '' })));
        rerender();
      });
      form.addEventListener('click', (e) => {
        const hue = e.target.closest('[data-hue]');
        const drop = e.target.closest('[data-drop]');
        if (hue) state.hue = Number(hue.dataset.hue);
        else if (drop) state.elements.splice(Number(drop.dataset.drop), 1);
        else return;
        rerender();
      });
    },
    save() {
      if (!state.name.trim()) return 'Le nom est obligatoire.';
      mutate((draft) => {
        const taken = draft.intrigues.some((s) => s.id === preset?.id);
        const key = id ?? (preset && !taken ? preset.id : newId(state.name, draft.intrigues));
        const item = { id: key, ...structuredClone(state), name: state.name.trim() };
        const index = draft.intrigues.findIndex((s) => s.id === key);
        index < 0 ? draft.intrigues.push(item) : (draft.intrigues[index] = item);
      });
    },
    remove: id ? async () => {
      if (!(await confirmDialog({ title: 'Supprimer l’intrigue ?', text: 'Les films et séries restent dans la liste.', ok: 'Supprimer', danger: true }))) return;
      await dismiss(1);
      location.hash = '#/intrigues';
      mutate((d) => (d.intrigues = d.intrigues.filter((s) => s.id !== id)));
      snackbar('Intrigue supprimée du brouillon');
    } : null,
  });
}

/* ---------- Niveaux d'importance ---------- */
export function editLevels() {
  const state = { levels: structuredClone(data().importance) };
  formSheet({
    label: 'Niveaux d’importance',
    state,
    view: () => html`
      ${state.levels.map((l, i) => html`<div class="link-edit">
        ${field('Nom', html`<input data-i="${i}" data-k="label" value="${l.label}" autocomplete="off">`)}
        ${field('Explication', html`<input data-i="${i}" data-k="description" value="${l.description}" autocomplete="off">`)}
        <div class="row end">
          <button type="button" class="icon-btn ripple" data-move="${i}" data-dir="-1" aria-label="Monter" ${i === 0 ? html`disabled` : ''}>${icon('up')}</button>
          <button type="button" class="icon-btn ripple" data-move="${i}" data-dir="1" aria-label="Descendre" ${i === state.levels.length - 1 ? html`disabled` : ''}>${icon('down')}</button>
          <button type="button" class="icon-btn ripple" data-drop="${i}" aria-label="Supprimer">${icon('trash')}</button>
        </div></div>`)}
      <button type="button" class="btn tonal ripple" data-new>${icon('plus')}Ajouter un niveau</button>`,
    bind(form, rerender) {
      form.addEventListener('input', (e) => {
        const { i, k } = e.target.dataset;
        if (k) state.levels[i][k] = e.target.value;
      });
      form.addEventListener('click', (e) => {
        const move = e.target.closest('[data-move]');
        const drop = e.target.closest('[data-drop]');
        if (move) {
          const i = Number(move.dataset.move);
          const j = i + Number(move.dataset.dir);
          [state.levels[i], state.levels[j]] = [state.levels[j], state.levels[i]];
        } else if (drop) state.levels.splice(Number(drop.dataset.drop), 1);
        else if (e.target.closest('[data-new]')) state.levels.push({ id: newId('niveau', state.levels), label: 'Nouveau niveau', description: '' });
        else return;
        rerender();
      });
    },
    save() {
      if (state.levels.some((l) => !l.label.trim())) return 'Chaque niveau a besoin d’un nom.';
      mutate((d) => (d.importance = structuredClone(state.levels)));
    },
  });
}

/* ---------- Publication ---------- */
let publishing = false;
export async function publishDraft() {
  if (publishing) return;
  const cfg = github();
  if (!cfg.owner || !cfg.repo || !cfg.token) {
    const open = await confirmDialog({
      title: 'Publication pas encore reliée',
      text: 'Votre brouillon est conservé. Pour publier, l’application doit être en ligne et reliée à GitHub : compte, dépôt et jeton, dans Réglages → Espace éditeur.',
      ok: 'Ouvrir les réglages', cancel: 'Fermer',
    });
    if (open) location.hash = '#/reglages';
    return;
  }
  publishing = true;
  const overlay = el(html`<div class="dialog-layer"><div class="scrim"></div><div class="busy">${loader()}<p>Publication…</p></div></div>`);
  document.body.append(overlay);
  try {
    const sent = await publish(async () => {
      overlay.hidden = true;
      const ok = await confirmDialog({
        title: 'La version en ligne a changé',
        text: 'Elle a été modifiée depuis le début de votre brouillon (un autre appareil ?). Publier écrasera ces changements.',
        ok: 'Écraser', danger: true,
      });
      overlay.hidden = false;
      return ok;
    });
    if (sent) snackbar('Publié. Visible par tous dans 1 à 2 minutes.', { duration: 6000 });
  } catch (error) {
    snackbar(error instanceof TypeError ? 'Pas de connexion : le brouillon est conservé.' : error.message, { duration: 7000 });
  } finally {
    overlay.remove();
    publishing = false;
  }
}

export async function dropDraft() {
  if (!(await confirmDialog({ title: 'Supprimer le brouillon ?', text: 'Toutes les modifications non publiées seront perdues.', ok: 'Supprimer', danger: true }))) return;
  discardDraft();
  snackbar('Brouillon supprimé');
}
