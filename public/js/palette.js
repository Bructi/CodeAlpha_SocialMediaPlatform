/**
 * Raycast & Linear Style Global Command Palette (Ctrl+K / Cmd+K)
 */
import { api } from './api.js';

let paletteModal = null;
let selectedIndex = 0;
let currentItems = [];

const DEFAULT_COMMANDS = [
  { icon: '⚡', label: 'Go to Transmissions Feed', action: () => window.location.href = 'index.html' },
  { icon: '👤', label: 'View Your Profile', action: () => {
    const user = api.getCurrentUser();
    if (user) window.location.href = `profile.html?id=${user.id}`;
    else window.location.href = 'login.html';
  }},
  { icon: '🔖', label: 'View Saved Bookmarks', action: () => {
    if (window.switchFeedTab) window.switchFeedTab('saved');
    else window.location.href = 'index.html?tab=saved';
  }},
  { icon: '✏️', label: 'Compose New Transmission', action: () => {
    const composer = document.getElementById('composer-content');
    if (composer) {
      composer.focus();
      composer.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.location.href = 'index.html';
    }
  }},
  { icon: '📋', label: 'Copy Profile Permalink', action: async () => {
    const user = api.getCurrentUser();
    if (user) {
      const url = `${window.location.origin}/profile.html?id=${user.id}`;
      await navigator.clipboard.writeText(url);
      if (window.toast) window.toast('Profile permalink copied!', 'success');
    }
  }},
  { icon: '🚪', label: 'Log Out of Network', action: () => {
    api.clearAuth();
    window.location.href = 'index.html';
  }},
];

export function initCommandPalette() {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      togglePalette();
    }
    if (e.key === 'Escape' && paletteModal) {
      closePalette();
    }
  });

  // Wire search input in nav to also open palette
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('focus', (e) => {
      e.preventDefault();
      searchInput.blur();
      openPalette();
    });
  }
}

function openPalette() {
  if (paletteModal) return;

  const overlay = document.createElement('div');
  overlay.className = 'palette-overlay';
  overlay.innerHTML = `
    <div class="palette-container">
      <div class="palette-input-wrap">
        <span class="palette-search-icon">🔍</span>
        <input type="text" class="palette-input" placeholder="Type a command or search developers... (ESC to close)" autofocus>
        <span class="palette-kbd">ESC</span>
      </div>
      <div class="palette-results"></div>
      <div class="palette-footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span>
        <span><kbd>↵</kbd> Select</span>
        <span><kbd>ESC</kbd> Close</span>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  paletteModal = overlay;

  const input = overlay.querySelector('.palette-input');
  const results = overlay.querySelector('.palette-results');

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closePalette();
  });

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      renderItems(DEFAULT_COMMANDS, results);
      return;
    }

    // Filter static commands
    const filteredCommands = DEFAULT_COMMANDS.filter(c => c.label.toLowerCase().includes(q));

    // Dynamic search users
    api.searchUsers(q).then(({ users }) => {
      const userItems = (users || []).map(u => ({
        icon: '👨‍💻',
        label: `View ${u.name} (@${u.email})`,
        action: () => window.location.href = `profile.html?id=${u.id}`
      }));
      renderItems([...userItems, ...filteredCommands], results);
    }).catch(() => {
      renderItems(filteredCommands, results);
    });
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = (selectedIndex + 1) % currentItems.length;
      updateSelected(results);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = (selectedIndex - 1 + currentItems.length) % currentItems.length;
      updateSelected(results);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (currentItems[selectedIndex]) {
        currentItems[selectedIndex].action();
        closePalette();
      }
    }
  });

  renderItems(DEFAULT_COMMANDS, results);
  setTimeout(() => input.focus(), 50);
}

function closePalette() {
  if (!paletteModal) return;
  paletteModal.remove();
  paletteModal = null;
}

function togglePalette() {
  if (paletteModal) closePalette();
  else openPalette();
}

function renderItems(items, container) {
  currentItems = items;
  selectedIndex = 0;
  container.innerHTML = '';

  if (items.length === 0) {
    container.innerHTML = `<div class="palette-empty">No commands or builders found</div>`;
    return;
  }

  items.forEach((item, idx) => {
    const el = document.createElement('div');
    el.className = `palette-item ${idx === 0 ? 'selected' : ''}`;
    el.innerHTML = `
      <span class="palette-item-icon">${item.icon}</span>
      <span class="palette-item-label">${item.label}</span>
      <span class="palette-item-action">↵</span>
    `;
    el.addEventListener('click', () => {
      item.action();
      closePalette();
    });
    el.addEventListener('mouseenter', () => {
      selectedIndex = idx;
      updateSelected(container);
    });
    container.appendChild(el);
  });
}

function updateSelected(container) {
  const children = container.querySelectorAll('.palette-item');
  children.forEach((child, idx) => {
    child.classList.toggle('selected', idx === selectedIndex);
    if (idx === selectedIndex) {
      child.scrollIntoView({ block: 'nearest' });
    }
  });
}
