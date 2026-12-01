import { mountSceneDeck } from './real-showcase.js?v=45';
import { mountUsage } from './usage-showcase.js';

const root = document.documentElement;
const topbar = document.getElementById('topbar');
const themeButton = document.querySelector('.theme-toggle');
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
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.content = getComputedStyle(root).getPropertyValue('--page').trim() || (isDark ? '#0b0b0e' : '#faf9f7');
  }
}

const initialTheme = storedTheme();
applyTheme(initialTheme === 'dark' || initialTheme === 'light' ? initialTheme : systemTheme.matches ? 'dark' : 'light');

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

function syncTopbar() {
  topbar?.classList.toggle('is-scrolled', window.scrollY > 12);
}
window.addEventListener('scroll', syncTopbar, { passive: true });
syncTopbar();

// Mount the genuine native Pimi captures & live real-ui scenes across each chapter.
const decks = [
  [
    '#overview-window',
    [
      { id: 'agent', label: 'Chat & Swarm' },
      { id: 'agents', label: 'Agent Grid' },
      { id: 'tasks', label: 'Tasks' },
      { id: 'ide', label: 'IDE' },
      { id: 'review-overview', label: 'PR Review' },
      { id: 'spaces', label: 'Spaces' },
      { id: 'automations', label: 'Automations' },
    ],
    { hero: true, live: true, lazy: false, labeled: true, autoplay: false },
  ],
  [
    '#deck-orchestration',
    [
      { id: 'agent', label: 'Chat' },
      { id: 'agents', label: 'Agent Grid' },
      { id: 'tasks', label: 'Tasks Board' },
      { id: 'task-detail', label: 'Task Detail' },
    ],
    { live: true, lazy: true, labeled: true },
  ],
  [
    '#deck-autonomy',
    [
      { id: 'automations', label: 'Automations' },
      { id: 'automation-output', label: 'Run Report' },
      { id: 'attack', label: 'Attack Mode' },
    ],
    { live: true, lazy: true, labeled: true },
  ],
  [
    '#deck-review',
    [
      { id: 'ide', label: 'Editor' },
      { id: 'ide-references', label: 'References' },
      { id: 'ide-annotation', label: 'Annotate' },
      { id: 'ide-annotation-chat', label: 'In Chat' },
      { id: 'review-overview', label: 'Review Inbox' },
      { id: 'review-changes', label: 'Diff' },
      { id: 'review-split', label: 'Split View' },
    ],
    { live: true, lazy: true, labeled: true },
  ],
  [
    '#deck-context',
    [
      { id: 'spaces', label: 'Spaces' },
      { id: 'spaces-paper', label: 'Papers' },
      { id: 'visual', label: 'Live Visuals' },
      { id: 'memory', label: 'Shared Memory' },
      { id: 'profile', label: 'Profiles' },
    ],
    { live: true, lazy: true, labeled: true },
  ],
  [
    '#deck-mobile',
    [
      { id: 'mobile-chat', label: 'Mobile Chat' },
      { id: 'mobile-tasks', label: 'Mobile Tasks' },
      { id: 'mobile-task-detail', label: 'Task Detail' },
      { id: 'ask-pimi', label: 'Ask Pimi Voice' },
    ],
    { live: true, lazy: true, labeled: true },
  ],
];

await Promise.all(
  decks.map(([selector, scenes, options]) => {
    const node = document.querySelector(selector);
    return node ? mountSceneDeck(node, scenes, options) : Promise.resolve();
  }),
);

const usageNode = document.querySelector('#usage-window');
if (usageNode) mountUsage(usageNode);

// Subtle footer Pet Pimi interaction.
for (const pet of document.querySelectorAll('.pet')) {
  let timer;
  pet.addEventListener('click', () => {
    pet.setAttribute('data-petted', '');
    clearTimeout(timer);
    timer = setTimeout(() => pet.removeAttribute('data-petted'), 1200);
  });
}
