// Couleurs dynamiques (rôles Material 3), mode clair/sombre et courbes "ressort".

export const PALETTES = [
  { id: 'rouge', label: 'Rouge', hue: 25 },
  { id: 'ambre', label: 'Ambre', hue: 70 },
  { id: 'foret', label: 'Forêt', hue: 150 },
  { id: 'ocean', label: 'Océan', hue: 245 },
  { id: 'violet', label: 'Violet', hue: 305 },
];

/* ---------- OKLCH -> sRGB ---------- */
function oklchToRgb(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
}

export function hex(L, C, H) {
  let c = C;
  let rgb = oklchToRgb(L, c, H);
  while (c > 0 && rgb.some((v) => v < -0.001 || v > 1.001)) {
    c -= 0.004;
    rgb = oklchToRgb(L, Math.max(c, 0), H);
  }
  return '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
}

export function scheme(hue, dark) {
  const h = hue;
  const t = (hue + 60) % 360;
  const p = (l, c = 0.17) => hex(l, c, h);
  const n = (l, c = 0.012) => hex(l, c, h);
  const s = (l) => hex(l, 0.055, h);
  const tr = (l, c = 0.12) => hex(l, c, t);
  return dark
    ? {
        primary: p(0.82, 0.12), 'on-primary': p(0.28, 0.1), 'primary-container': p(0.42, 0.13), 'on-primary-container': p(0.93, 0.05),
        'secondary-container': s(0.38), 'on-secondary-container': s(0.92),
        tertiary: tr(0.83, 0.1), 'on-tertiary': tr(0.28, 0.08), 'tertiary-container': tr(0.42, 0.09), 'on-tertiary-container': tr(0.93, 0.05),
        surface: n(0.165), 'on-surface': n(0.93), 'on-surface-variant': n(0.8, 0.025),
        'surface-low': n(0.2), 'surface-container': n(0.23, 0.016), 'surface-high': n(0.27, 0.018), 'surface-highest': n(0.32, 0.02),
        outline: n(0.64, 0.025), 'outline-variant': n(0.39, 0.025),
        error: hex(0.8, 0.12, 27), 'error-container': hex(0.4, 0.14, 27), 'on-error-container': hex(0.92, 0.05, 27),
        'inverse-surface': n(0.92), 'inverse-on-surface': n(0.27), 'inverse-primary': p(0.5),
      }
    : {
        primary: p(0.5), 'on-primary': '#ffffff', 'primary-container': p(0.91, 0.055), 'on-primary-container': p(0.3, 0.11),
        'secondary-container': s(0.9), 'on-secondary-container': s(0.3),
        tertiary: tr(0.5, 0.11), 'on-tertiary': '#ffffff', 'tertiary-container': tr(0.9, 0.07), 'on-tertiary-container': tr(0.3, 0.08),
        surface: n(0.975, 0.008), 'on-surface': n(0.22), 'on-surface-variant': n(0.42, 0.03),
        'surface-low': n(0.955, 0.012), 'surface-container': n(0.935, 0.016), 'surface-high': n(0.915, 0.019), 'surface-highest': n(0.89, 0.022),
        outline: n(0.56, 0.03), 'outline-variant': n(0.82, 0.025),
        error: hex(0.52, 0.2, 27), 'error-container': hex(0.91, 0.05, 27), 'on-error-container': hex(0.33, 0.13, 27),
        'inverse-surface': n(0.29), 'inverse-on-surface': n(0.95), 'inverse-primary': p(0.82, 0.12),
      };
}

/* ---------- Lever / coucher du soleil (équation du lever de soleil) ---------- */
export function sunTimes(date, lat, lon) {
  const rad = Math.PI / 180;
  const sin = (d) => Math.sin(d * rad);
  const cos = (d) => Math.cos(d * rad);
  const noonUTC = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const n = Math.round(noonUTC / 86400000 + 2440587.5 - 2451545.0);
  const J = n + 0.0008 - lon / 360;
  const M = (357.5291 + 0.98560028 * J) % 360;
  const C = 1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const transit = 2451545.0 + J + 0.0053 * sin(M) - 0.0069 * sin(2 * lambda);
  const decl = Math.asin(sin(lambda) * sin(23.4397)) / rad;
  const cosW = (sin(-0.833) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl));
  if (cosW > 1) return { polar: 'night' };
  if (cosW < -1) return { polar: 'day' };
  const w = Math.acos(cosW) / rad;
  const toDate = (j) => new Date((j - 2440587.5) * 86400000);
  return { sunrise: toDate(transit - w / 360), sunset: toDate(transit + w / 360) };
}

const ZONES = {
  'Europe/Paris': [48.9, 2.4], 'Europe/Zurich': [46.9, 7.4], 'Europe/Brussels': [50.8, 4.4],
  'Europe/Luxembourg': [49.6, 6.1], 'America/Toronto': [45.5, -73.6], 'America/Montreal': [45.5, -73.6],
};

export function guessCoords() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (ZONES[zone]) return ZONES[zone];
  const year = new Date().getFullYear();
  const offset = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  return [46, -offset / 4];
}

/* ---------- Application du thème ---------- */
const media = window.matchMedia('(prefers-color-scheme: dark)');
let prefs = { mode: 'system', hue: 25, coords: null };
let timer;
let onChange = () => {};
export let isDark = media.matches;

function computeDark() {
  if (prefs.mode === 'light') return false;
  if (prefs.mode === 'dark') return true;
  if (prefs.mode === 'sun') {
    const [lat, lon] = prefs.coords || guessCoords();
    const now = new Date();
    const sun = sunTimes(now, lat, lon);
    if (sun.polar) return sun.polar === 'night';
    return now < sun.sunrise || now >= sun.sunset;
  }
  return media.matches;
}

function scheduleNext() {
  clearTimeout(timer);
  if (prefs.mode !== 'sun') return;
  const [lat, lon] = prefs.coords || guessCoords();
  const now = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
  const events = [sunTimes(now, lat, lon), sunTimes(tomorrow, lat, lon)]
    .flatMap((s) => (s.polar ? [] : [s.sunrise, s.sunset]))
    .filter((d) => d > now);
  const wait = events.length ? events[0] - now + 1000 : 3600000;
  timer = setTimeout(() => apply(true), Math.min(wait, 3600000));
}

export function apply(animate = false) {
  const dark = computeDark();
  const changed = dark !== isDark;
  isDark = dark;
  const paint = () => {
    const root = document.documentElement;
    const colors = scheme(prefs.hue, dark);
    for (const [k, v] of Object.entries(colors)) root.style.setProperty('--' + k, v);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = dark ? 'dark' : 'light';
    setBarColor(colors.surface);
    try {
      localStorage.setItem('fr.boot', JSON.stringify({ dark, surface: colors.surface, on: colors['on-surface'] }));
    } catch {}
    if (changed) onChange();
  };
  if (animate && changed && document.startViewTransition && !document.hidden) document.startViewTransition(paint);
  else paint();
  scheduleNext();
}

/** Couleur de la barre d'état (Android et iOS en mode installé). */
export function setBarColor(color) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
}

export function setTheme(next, animate = true) {
  prefs = { ...prefs, ...next };
  if (animate && document.startViewTransition && !document.hidden) {
    document.startViewTransition(() => apply(false));
  } else apply(false);
}

export function initTheme(initial, listener) {
  prefs = { ...prefs, ...initial };
  apply();
  onChange = listener;
  media.addEventListener('change', () => apply(true));
  document.addEventListener('visibilitychange', () => !document.hidden && apply(true));
}

/* ---------- Ressorts Material 3 Expressive traduits en easing linear() ---------- */
function spring(damping, stiffness) {
  const w0 = Math.sqrt(stiffness);
  const wd = w0 * Math.sqrt(1 - damping * damping);
  const x = (t) =>
    damping >= 1
      ? 1 - Math.exp(-w0 * t) * (1 + w0 * t)
      : 1 - Math.exp(-damping * w0 * t) * (Math.cos(wd * t) + ((damping * w0) / wd) * Math.sin(wd * t));
  const duration = Math.min(1.2, -Math.log(0.002) / (damping * w0) + (damping >= 1 ? 0.12 : 0));
  const points = [];
  for (let i = 0; i <= 40; i++) points.push(i === 40 ? 1 : +x((i / 40) * duration).toFixed(4));
  return { easing: `linear(${points.join(',')})`, ms: Math.round(duration * 1000) };
}

export function initMotion() {
  if (!window.CSS?.supports?.('animation-timing-function', 'linear(0, 0.5, 1)')) return;
  const tokens = {
    'fast-spatial': spring(0.6, 800),
    spatial: spring(0.75, 380),
    'slow-spatial': spring(0.8, 200),
    effects: spring(1, 1600),
  };
  for (const [name, t] of Object.entries(tokens)) {
    document.documentElement.style.setProperty(`--spring-${name}`, t.easing);
    document.documentElement.style.setProperty(`--dur-${name}`, t.ms + 'ms');
  }
}
