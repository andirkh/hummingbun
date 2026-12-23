import { mountIslands } from 'hummingbun/islands';
import Counter from './components/Counter';
import Search from './components/Search';

const registry = { counter: Counter, search: Search };

function initSidebarToggle() {
  const toggle = document.querySelector<HTMLButtonElement>('.sidebar-toggle');
  const sidebar = document.getElementById('site-sidebar');
  const closeButton =
    document.querySelector<HTMLButtonElement>('.sidebar-close');
  const overlay = document.querySelector<HTMLElement>('.sidebar-overlay');
  if (!toggle || !sidebar) return;

  const setOpen = (open: boolean, restoreFocus = true) => {
    if (sidebar.classList.contains('is-open') === open) return;
    sidebar.classList.toggle('is-open', open);
    document.body.classList.toggle('sidebar-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    const label = toggle.querySelector('.sidebar-toggle-label');
    if (label) label.textContent = open ? 'Close' : 'Menu';
    if (open) {
      closeButton?.focus();
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  };

  toggle.addEventListener('click', () => {
    setOpen(!sidebar.classList.contains('is-open'));
  });

  closeButton?.addEventListener('click', () => setOpen(false));

  overlay?.addEventListener('click', () => setOpen(false));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
      setOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) setOpen(false, false);
  });
}

function mount() {
  mountIslands(registry);
  initSidebarToggle();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount);
} else {
  mount();
}
