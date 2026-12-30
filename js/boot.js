// Avant le premier rendu : reprend les dernières couleurs pour éviter un éclair blanc ou noir.
try {
  const boot = JSON.parse(localStorage.getItem('fr.boot'));
  if (boot) {
    document.documentElement.style.setProperty('--surface', boot.surface);
    document.documentElement.style.setProperty('--on-surface', boot.on);
    document.documentElement.style.colorScheme = boot.dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = boot.surface;
  }
} catch {}
