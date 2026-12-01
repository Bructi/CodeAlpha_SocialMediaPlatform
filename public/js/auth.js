/* Auth UI: login / register forms and shared nav state (notifications + search) */
import { api } from './api.js';
import { resolveAvatar, getFallbackAvatar } from './avatar.js';
import { initCommandPalette } from './palette.js';

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginError = document.getElementById('login-error');
const registerError = document.getElementById('register-error');

function showError(el, msg) {
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
}
function hideError(el) {
  if (!el) return;
  el.hidden = true;
}

async function handleLogin(e) {
  e.preventDefault();
  hideError(loginError);
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;

  try {
    const { user, token } = await api.login({ email, password });
    api.setAuth(user, token);
    window.location.href = 'index.html';
  } catch (err) {
    showError(loginError, err.message || 'Login failed. Try again.');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  hideError(registerError);
  const name = document.getElementById('register-name').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;

  try {
    const { user, token } = await api.register({ name, email, password });
    api.setAuth(user, token);
    window.location.href = 'index.html';
  } catch (err) {
    showError(registerError, err.message || 'Registration failed. Try again.');
  }
}

if (loginForm) loginForm.addEventListener('submit', handleLogin);
if (registerForm) registerForm.addEventListener('submit', handleRegister);

// 1-Click Demo Login buttons on login.html
document.querySelectorAll('.demo-login-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const email = btn.dataset.email;
    if (!email) return;
    hideError(loginError);
    try {
      const { user, token } = await api.login({ email, password: 'password123' });
      api.setAuth(user, token);
      window.location.href = 'index.html';
    } catch (err) {
      showError(loginError, err.message || 'Demo login failed.');
    }
  });
});

/* Notifications dropdown */
let notifDropdownEl = null;
let notifBadgeEl = null;

function buildNotificationsDropdown(notifications) {
  const wrap = document.createElement('div');
  wrap.className = 'notif-dropdown';
  wrap.style.position = 'absolute';
  wrap.style.right = '0';
  wrap.style.top = 'calc(100% + 8px)';
  wrap.style.width = '300px';
  wrap.style.background = '#fff';
  wrap.style.border = '1px solid var(--border)';
  wrap.style.borderRadius = '6px';
  wrap.style.boxShadow = '0 10px 25px rgba(0,0,0,0.15)';
  wrap.style.zIndex = '100';
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';

  const header = document.createElement('div');
  header.style.padding = '10px 14px';
  header.style.borderBottom = '1px solid var(--border-soft)';
  header.style.fontWeight = '600';
  header.style.fontSize = '0.95rem';
  header.style.color = 'var(--ink)';
  header.textContent = 'Notifications';
  wrap.appendChild(header);

  const list = document.createElement('div');
  list.style.padding = '8px 0';
  list.style.maxHeight = '340px';
  list.style.overflowY = 'auto';

  if (!notifications || notifications.length === 0) {
    const empty = document.createElement('div');
    empty.style.padding = '12px 14px';
    empty.style.color = 'var(--text-muted)';
    empty.style.fontSize = '0.9rem';
    empty.textContent = 'No notifications yet.';
    list.appendChild(empty);
  } else {
    notifications.forEach((n) => {
      const item = document.createElement('div');
      item.style.padding = '10px 14px';
      item.style.borderBottom = '1px solid var(--border-soft)';
      item.style.cursor = 'pointer';
      item.style.fontSize = '0.9rem';
      item.style.display = 'flex';
      item.style.gap = '10px';
      item.style.alignItems = 'flex-start';

      const avatar = document.createElement('img');
      const actorName = n.actor_name || 'Someone';
      avatar.src = resolveAvatar(n.actor_avatar, actorName);
      avatar.onerror = () => {
        avatar.src = getFallbackAvatar(actorName);
        avatar.onerror = null;
      };
      avatar.style.width = '32px';
      avatar.style.height = '32px';
      avatar.style.borderRadius = '50%';
      avatar.style.objectFit = 'cover';
      avatar.style.flexShrink = '0';

      const body = document.createElement('div');
      body.style.flex = '1';
      body.style.minWidth = '0';

      const action = document.createElement('div');
      action.style.fontWeight = '600';
      action.style.color = 'var(--ink)';
      action.style.fontSize = '0.88rem';
      action.textContent = n.actor_name || 'Someone';

      const verb = document.createElement('span');
      verb.style.fontWeight = '400';
      verb.style.color = 'var(--text-muted)';
      verb.textContent = n.type === 'follow' ? ' started following you' :
        n.type === 'like' ? ' liked your post' :
          n.type === 'comment' ? ' commented on your post' : ' interacted with you';

      const time = document.createElement('div');
      time.style.fontSize = '0.75rem';
      time.style.color = 'var(--text-muted)';
      time.style.marginTop = '4px';
      time.textContent = new Date(n.created_at).toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });

      item.appendChild(avatar);
      body.appendChild(action);
      body.appendChild(verb);
      body.appendChild(time);
      item.appendChild(body);
      list.appendChild(item);
    });
  }

  wrap.appendChild(list);
  return wrap;
}

async function loadNotificationsBadge() {
  try {
    const { unread_count } = await api.getUnreadCount();
    if (notifBadgeEl) {
      if (unread_count > 0) {
        notifBadgeEl.hidden = false;
        notifBadgeEl.textContent = unread_count > 9 ? '9+' : unread_count;
      } else {
        notifBadgeEl.hidden = true;
      }
    }
  } catch (e) {
    // ignore
  }
}

async function toggleNotifications() {
  if (notifDropdownEl) {
    notifDropdownEl.remove();
    notifDropdownEl = null;
    return;
  }
  try {
    const { notifications } = await api.getNotifications();
    notifDropdownEl = buildNotificationsDropdown(notifications);
    const btn = document.getElementById('nav-notifications');
    if (btn) btn.appendChild(notifDropdownEl);
    // Mark all as read
    try {
      // notif read handled per item; here just refresh badge
      await loadNotificationsBadge();
    } catch (e) { /* ignore */ }
  } catch (e) {
    console.error('Notifications error:', e);
  }
}

/* Search users */
let searchResultsEl = null;

function buildSearchResults(users) {
  const wrap = document.createElement('div');
  wrap.className = 'search-dropdown';
  wrap.style.position = 'absolute';
  wrap.style.right = '0';
  wrap.style.top = 'calc(100% + 8px)';
  wrap.style.width = '260px';
  wrap.style.background = '#fff';
  wrap.style.border = '1px solid var(--border)';
  wrap.style.borderRadius = '6px';
  wrap.style.boxShadow = '0 10px 25px rgba(0,0,0,0.15)';
  wrap.style.zIndex = '100';
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';

  const header = document.createElement('div');
  header.style.padding = '10px 14px';
  header.style.borderBottom = '1px solid var(--border-soft)';
  header.style.fontWeight = '600';
  header.style.fontSize = '0.95rem';
  header.style.color = 'var(--ink)';
  header.textContent = 'People';
  wrap.appendChild(header);

  const list = document.createElement('div');
  list.style.padding = '6px 0';
  list.style.maxHeight = '300px';
  list.style.overflowY = 'auto';

  if (!users || users.length === 0) {
    const empty = document.createElement('div');
    empty.style.padding = '12px 14px';
    empty.style.color = 'var(--text-muted)';
    empty.style.fontSize = '0.9rem';
    empty.textContent = 'No results.';
    list.appendChild(empty);
  } else {
    users.forEach((u) => {
      const item = document.createElement('div');
      item.style.padding = '10px 14px';
      item.style.borderBottom = '1px solid var(--border-soft)';
      item.style.cursor = 'pointer';
      item.style.display = 'flex';
      item.style.alignItems = 'center';
      item.style.gap = '10px';

      const avatar = document.createElement('img');
      const userName = u.name || 'User';
      avatar.src = resolveAvatar(u.avatar_url, userName);
      avatar.onerror = () => {
        avatar.src = getFallbackAvatar(userName);
        avatar.onerror = null;
      };
      avatar.style.width = '30px';
      avatar.style.height = '30px';
      avatar.style.borderRadius = '50%';
      avatar.style.objectFit = 'cover';
      avatar.style.flexShrink = '0';

      const info = document.createElement('div');
      info.style.flex = '1';
      info.style.minWidth = '0';

      const name = document.createElement('div');
      name.style.fontWeight = '600';
      name.style.color = 'var(--ink)';
      name.style.fontSize = '0.9rem';
      name.textContent = u.name;

      const email = document.createElement('div');
      email.style.fontSize = '0.8rem';
      email.style.color = 'var(--text-muted)';
      email.textContent = u.email;

      info.appendChild(name);
      info.appendChild(email);
      item.appendChild(avatar);
      item.appendChild(info);

      item.addEventListener('click', () => {
        window.location.href = 'profile.html?id=' + u.id;
      });

      list.appendChild(item);
    });
  }

  wrap.appendChild(list);
  return wrap;
}

export function initAuthNav() {
  initCommandPalette();
  const user = api.getCurrentUser();
  const navUser = document.getElementById('nav-user');
  const navLogin = document.getElementById('nav-login');
  const navRegister = document.getElementById('nav-register');
  const navLogout = document.getElementById('nav-logout');
  const navMyProfile = document.getElementById('nav-my-profile');
  const navNotifications = document.getElementById('nav-notifications');
  notifBadgeEl = document.getElementById('notif-badge');

  if (user) {
    if (navUser) {
      navUser.textContent = user.name;
      navUser.hidden = false;
    }
    if (navMyProfile) navMyProfile.hidden = false;
    if (navLogout) navLogout.hidden = false;
    if (navLogin) navLogin.hidden = true;
    if (navRegister) navRegister.hidden = true;
    if (navNotifications) {
      navNotifications.hidden = false;
      loadNotificationsBadge();
      setInterval(loadNotificationsBadge, 60000);
    }
  } else {
    if (navUser) navUser.hidden = true;
    if (navMyProfile) navMyProfile.hidden = true;
    if (navLogout) navLogout.hidden = true;
    if (navLogin) navLogin.hidden = false;
    if (navRegister) navRegister.hidden = false;
    if (navNotifications) navNotifications.hidden = true;
  }

  const logoutBtn = document.getElementById('btn-logout') || document.getElementById('nav-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      api.clearAuth();
      window.location.href = 'index.html';
    });
  }

  // Notifications dropdown toggle
  if (navNotifications) {
    navNotifications.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleNotifications();
    });
    document.addEventListener('click', () => {
      if (notifDropdownEl) {
        notifDropdownEl.remove();
        notifDropdownEl = null;
      }
    });
  }

  // Search & Command Palette trigger
  const searchForm = document.getElementById('search-form');
  const searchInput = document.getElementById('search-input');
  if (searchForm && user) {
    searchForm.style.display = 'block';

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim();
      if (!q) {
        if (searchResultsEl) {
          searchResultsEl.remove();
          searchResultsEl = null;
        }
        return;
      }
      api.searchUsers(q).then(({ users }) => {
        if (searchResultsEl) {
          searchResultsEl.remove();
          searchResultsEl = null;
        }
        searchResultsEl = buildSearchResults(users);
        searchForm.appendChild(searchResultsEl);
      }).catch(() => {});
    });

    document.addEventListener('click', (e) => {
      if (searchResultsEl && !searchInput.contains(e.target) && !searchResultsEl.contains(e.target)) {
        searchResultsEl.remove();
        searchResultsEl = null;
      }
    });
  }
}
