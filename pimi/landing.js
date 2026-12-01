const root = document.documentElement;
const themeButton = document.querySelector('.theme-toggle');
const screenshot = document.getElementById('pimi-screenshot');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');

function storedTheme() {
  try {
    return localStorage.getItem('pimi-site-theme');
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === 'dark';
  if (themeButton) {
    themeButton.setAttribute('aria-pressed', String(isDark));
    themeButton.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  if (screenshot) {
    const nextSrc = isDark ? screenshot.dataset.dark : screenshot.dataset.light;
    if (nextSrc && screenshot.getAttribute('src') !== nextSrc) {
      screenshot.setAttribute('src', nextSrc);
    }
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = getComputedStyle(root).getPropertyValue('--page').trim() || (isDark ? '#1b1a1d' : '#faf7f6');
  }
}

const initial = storedTheme();
applyTheme(initial === 'dark' || initial === 'light' ? initial : systemTheme.matches ? 'dark' : 'light');

themeButton?.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem('pimi-site-theme', next);
  } catch {
    // Ignore storage errors in private browsing.
  }
});

systemTheme.addEventListener('change', () => {
  if (!storedTheme()) applyTheme(systemTheme.matches ? 'dark' : 'light');
});
