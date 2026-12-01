/* Profile page: user info, follow/unfollow, their posts, bio edit */
import { api } from './api.js';
import { initAuthNav } from './auth.js';
import { resolveAvatar, getFallbackAvatar } from './avatar.js';
import { formatContent } from './markdown.js';
import { initCommandPalette } from './palette.js';

const urlParams = new URLSearchParams(window.location.search);
const profileId = urlParams.get('id');

const avatarEl = document.getElementById('profile-avatar');
const nameEl = document.getElementById('profile-name');
const bioEl = document.getElementById('profile-bio');
const metaEl = document.getElementById('profile-meta');
const followBtn = document.getElementById('follow-btn');
const followersCountEl = document.getElementById('followers-count');
const followingCountEl = document.getElementById('following-count');
const chaiScoreEl = document.getElementById('chai-score');
const postsContainer = document.getElementById('profile-posts');
const emptyPosts = document.getElementById('empty-posts');
const editBioBtn = document.getElementById('edit-bio-btn');
const bioEditor = document.getElementById('bio-editor');
const bioText = document.getElementById('bio-text');
const saveBioBtn = document.getElementById('save-bio-btn');
const cancelBioBtn = document.getElementById('cancel-bio-btn');
const avatarUpload = document.getElementById('avatar-upload');
const statusBadge = document.getElementById('profile-status');
const techTagsList = document.getElementById('tech-tags-list');
const editStackBtn = document.getElementById('edit-stack-btn');
const editStatusBtn = document.getElementById('edit-status-btn');

const user = api.getCurrentUser();
const isOwn = user && String(user.id) === profileId;
let currentProfile = null;

function formatTime(iso) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  el.style.position = 'fixed';
  el.style.top = '16px';
  el.style.right = '16px';
  el.style.padding = '10px 16px';
  el.style.borderRadius = '6px';
  el.style.color = '#fff';
  el.style.background = type === 'success' ? '#2563eb' : type === 'error' ? '#b91c1c' : '#334155';
  el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
  el.style.zIndex = '1000';
  el.style.fontSize = '0.9rem';
  el.style.opacity = '0';
  el.style.transition = 'opacity 0.2s, transform 0.2s';
  el.style.transform = 'translateY(10px)';
  document.body.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  });
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(10px)';
    setTimeout(() => el.remove(), 200);
  }, 3000);
}

async function loadProfile() {
  try {
    const { user: profile } = await api.getUser(profileId);
    currentProfile = profile;
    document.title = `${profile.name} — Social`;
    nameEl.textContent = profile.name;
    bioEl.textContent = profile.bio || 'No bio yet.';
    bioEl.style.whiteSpace = 'pre-wrap';
    if (chaiScoreEl) {
      chaiScoreEl.textContent = profile.chai_score ?? 0;
    }
    if (avatarEl) {
      avatarEl.src = resolveAvatar(profile.avatar_url, profile.name);
      avatarEl.onerror = () => {
        avatarEl.src = getFallbackAvatar(profile.name);
        avatarEl.onerror = null;
      };
      avatarEl.alt = profile.name;
    }

    // Status Badge
    if (statusBadge) {
      if (profile.status_text) {
        statusBadge.textContent = profile.status_text;
        statusBadge.hidden = false;
      } else {
        statusBadge.hidden = true;
      }
    }

    // Tech Stack Tags
    if (techTagsList) {
      techTagsList.innerHTML = '';
      if (profile.tech_stack) {
        const tags = profile.tech_stack.split(',').map(t => t.trim()).filter(Boolean);
        tags.forEach(tag => {
          const chip = document.createElement('span');
          chip.className = 'tech-tag';
          chip.textContent = tag;
          techTagsList.appendChild(chip);
        });
      }
    }

    if (isOwn) {
      followBtn.hidden = true;
      editBioBtn.hidden = false;
      if (editStackBtn) editStackBtn.hidden = false;
      if (editStatusBtn) editStatusBtn.hidden = false;
      bioText.value = profile.bio || '';
      if (avatarUpload) avatarUpload.hidden = false;
    } else {
      followBtn.hidden = false;
      editBioBtn.hidden = true;
      if (editStackBtn) editStackBtn.hidden = true;
      if (editStatusBtn) editStatusBtn.hidden = true;
      const status = await api.getFollowStatus(profileId);
      followBtn.textContent = status.following ? 'Unfollow' : 'Follow';
      followBtn.className = status.following ? 'btn-outline' : 'btn-primary';
      followBtn.addEventListener('click', async () => {
        try {
          if (status.following) {
            await api.unfollowUser(profileId);
            status.following = false;
          } else {
            await api.followUser(profileId);
            status.following = true;
          }
          followBtn.textContent = status.following ? 'Unfollow' : 'Follow';
          followBtn.className = status.following ? 'btn-outline' : 'btn-primary';
          await loadCounts();
          toast(status.following ? 'Following.' : 'Unfollowed.', 'success');
        } catch (err) {
          toast(err.message || 'Could not update follow.', 'error');
        }
      });
    }

    await loadCounts();
    await loadPosts();
    await loadHeatmap();
  } catch (err) {
    document.body.innerHTML = `<div class="auth-card" style="text-align:center"><h2>User not found</h2><p>${escapeHtml(err.message)}</p><a href="index.html" class="btn btn-primary">Go to feed</a></div>`;
  }
}

async function loadCounts() {
  try {
    const { followers } = await api.getFollowers(profileId);
    const { following } = await api.getFollowing(profileId);
    if (followersCountEl) followersCountEl.textContent = followers.length;
    if (followingCountEl) followingCountEl.textContent = following.length;
  } catch (err) {
    console.error('Counts error:', err);
  }
}

async function loadPosts() {
  try {
    const { posts } = await api.getUserPosts(profileId);
    postsContainer.innerHTML = '';
    if (posts.length === 0) {
      emptyPosts.hidden = false;
      return;
    }
    emptyPosts.hidden = true;
    posts.forEach((p) => {
      postsContainer.appendChild(renderPost(p));
    });
  } catch (err) {
    console.error('Posts error:', err);
  }
}

function renderPost(p) {
  const el = document.createElement('article');
  el.className = 'post';
  const imageHtml = p.image_url ? `<img class="post-image" src="${escapeHtml(p.image_url)}" alt="Post image">` : '';
  const isOwn = user && String(p.user_id) === user.id;
  const delBtn = isOwn ? `<button class="btn btn-text btn-sm delete-post" data-id="${p.id}">Delete</button>` : '';

  const postAuthor = currentProfile ? currentProfile.name : (user ? user.name : 'Author');
  const postAvatar = currentProfile ? resolveAvatar(currentProfile.avatar_url, postAuthor) : (user ? resolveAvatar(user.avatar_url, postAuthor) : getFallbackAvatar(postAuthor));

  el.innerHTML = `
    <div class="post-header">
      <div class="avatar-wrap">
        <img class="avatar" src="${escapeHtml(postAvatar)}" alt="${escapeHtml(postAuthor)}">
      </div>
      <div class="post-meta">
        <div class="post-author">${escapeHtml(postAuthor)}</div>
        <div class="post-time">${formatTime(p.created_at)}</div>
      </div>
      ${delBtn}
    </div>
    <div class="post-content">${formatContent(p.content)}</div>
    ${imageHtml}
    <div class="post-actions">
      <span class="like-count">${p.like_count || 0} likes</span>
    </div>
  `;

  const avatarImg = el.querySelector('.avatar');
  if (avatarImg) {
    avatarImg.addEventListener('error', () => {
      avatarImg.src = getFallbackAvatar(postAuthor);
    }, { once: true });
  }

  if (isOwn) {
    el.querySelector('.delete-post').addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      try {
        await api.deletePost(p.id);
        el.remove();
        const remaining = postsContainer.querySelectorAll('.post');
        if (remaining.length === 0) emptyPosts.hidden = false;
        toast('Post deleted.', 'success');
      } catch (err) {
        toast(err.message || 'Could not delete post.', 'error');
      }
    });
  }

  return el;
}

async function updateAvatar(file) {
  const formData = new FormData();
  formData.append('avatar', file);
  try {
    const res = await fetch('/api/users/me/avatar', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + api.getToken() },
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload avatar');
    const data = await res.json();
    if (avatarEl) avatarEl.src = data.avatar_url;
    toast('Avatar updated.', 'success');
  } catch (err) {
    toast(err.message || 'Could not update avatar.', 'error');
  }
}

function initBioEditor() {
  if (!editBioBtn) return;
  editBioBtn.addEventListener('click', () => {
    bioEditor.hidden = false;
    editBioBtn.hidden = true;
    bioText.focus();
  });
  cancelBioBtn.addEventListener('click', () => {
    bioEditor.hidden = true;
    editBioBtn.hidden = false;
  });
  saveBioBtn.addEventListener('click', async () => {
    const val = bioText.value.trim();
    try {
      const res = await fetch('/api/users/me/bio', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + api.getToken(),
        },
        body: JSON.stringify({ bio: val }),
      });
      if (!res.ok) throw new Error('Failed to save bio');
      bioEl.textContent = val || 'No bio yet.';
      bioEditor.hidden = true;
      editBioBtn.hidden = false;
      toast('Bio updated.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save bio.', 'error');
    }
  });
}

function initAvatarUpload() {
  if (!avatarUpload || !isOwn) return;
  avatarUpload.addEventListener('change', () => {
    const file = avatarUpload.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('Please select an image file.', 'error');
      return;
    }
    updateAvatar(file);
  });
}

async function loadHeatmap() {
  const grid = document.getElementById('heatmap-grid');
  const totalEl = document.getElementById('heatmap-total');
  if (!grid) return;
  grid.innerHTML = '';
  try {
    const { activity } = await api.getActivityHeatmap(profileId);
    let total = 0;
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().split('T')[0];
      const count = (activity && activity[iso]) || 0;
      total += count;
      days.push({ date: iso, count });
    }

    if (totalEl) totalEl.textContent = `${total} contribution${total === 1 ? '' : 's'} (30d)`;

    days.forEach((day) => {
      const cell = document.createElement('div');
      let lvl = '';
      if (day.count === 1) lvl = 'level-1';
      else if (day.count === 2) lvl = 'level-2';
      else if (day.count === 3) lvl = 'level-3';
      else if (day.count >= 4) lvl = 'level-4';

      cell.className = `heatmap-cell ${lvl}`;
      cell.title = `${day.date}: ${day.count} contribution${day.count === 1 ? '' : 's'}`;
      grid.appendChild(cell);
    });
  } catch (err) {
    console.error('Heatmap error:', err);
  }
}

function initProfileExtras() {
  if (editStackBtn) {
    editStackBtn.addEventListener('click', async () => {
      const current = currentProfile && currentProfile.tech_stack ? currentProfile.tech_stack : 'TypeScript, Node.js, Express, SQLite, React';
      const input = prompt('Enter comma-separated technologies for your profile:', current);
      if (input === null) return;
      try {
        await api.updateTechStack(input.trim());
        toast('Tech stack updated.', 'success');
        loadProfile();
      } catch (err) {
        toast(err.message || 'Could not update tech stack.', 'error');
      }
    });
  }

  if (editStatusBtn) {
    editStatusBtn.addEventListener('click', async () => {
      const current = currentProfile && currentProfile.status_text ? currentProfile.status_text : '🟢 Shipping v2.4 // Microservices';
      const input = prompt('Enter your builder status badge:', current);
      if (input === null) return;
      try {
        await api.updateStatus(input.trim());
        toast('Status updated.', 'success');
        loadProfile();
      } catch (err) {
        toast(err.message || 'Could not update status.', 'error');
      }
    });
  }
}

export function initProfile() {
  initAuthNav();
  initCommandPalette();
  initBioEditor();
  initAvatarUpload();
  initProfileExtras();
  loadProfile();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProfile);
  } else {
    initProfile();
  }
}
