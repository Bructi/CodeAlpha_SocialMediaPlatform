/* Feed page: composer, reactions, polls, bookmarks, markdown */
import { api } from './api.js';
import { initAuthNav } from './auth.js';
import { resolveAvatar, getFallbackAvatar } from './avatar.js';
import { formatContent } from './markdown.js';
import { initCommandPalette } from './palette.js';

const composerForm = document.getElementById('composer-form');
const composerInput = document.getElementById('composer-content');
const imageInput = document.getElementById('composer-image');
const charCount = document.getElementById('char-count');
const postsContainer = document.getElementById('posts-container');
const emptyFeed = document.getElementById('empty-feed');
const togglePollBtn = document.getElementById('toggle-poll-btn');
const pollComposer = document.getElementById('poll-composer');
const tabExplore = document.getElementById('tab-explore');
const tabFeed = document.getElementById('tab-feed');
const tabSaved = document.getElementById('tab-saved');
const suggestionsList = document.getElementById('suggestions-list');
const feedSearchInput = document.getElementById('feed-search-input');
const feedSearchClear = document.getElementById('feed-search-clear');

const MAX_CHARS = 280;
let previewImageUrl = null;
let currentTab = 'explore'; // 'explore' | 'feed' | 'saved'
let activeTopic = null;
let searchQuery = '';
let searchDebounceTimer = null;

const TECH_REACTIONS = [
  { type: 'star', emoji: '❤️', label: 'Dil' },
  { type: 'fire', emoji: '🔥', label: 'Kadak' },
  { type: 'rocket', emoji: '☕', label: 'Chai' },
  { type: 'insight', emoji: '💡', label: 'Jugaad' },
  { type: 'bug', emoji: '🚀', label: 'Shabash' },
];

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

export function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  el.style.position = 'fixed';
  el.style.top = '16px';
  el.style.right = '16px';
  el.style.padding = '10px 16px';
  el.style.borderRadius = '6px';
  el.style.color = '#fff';
  el.style.background = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#1f2937';
  el.style.boxShadow = '0 8px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.1)';
  el.style.zIndex = '10000';
  el.style.fontSize = '0.85rem';
  el.style.fontFamily = 'var(--font-mono)';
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
window.toast = toast;

/**
 * Multi-Emoji Reactions & Utility Actions
 */
function createPostActionsComponent(post, user) {
  const container = document.createElement('div');
  container.className = 'post-actions-row';

  const reactionsGroup = document.createElement('div');
  reactionsGroup.className = 'reactions-group';

  function renderReactions(reactionsList, myReaction) {
    reactionsGroup.innerHTML = '';

    // Active or populated reactions
    TECH_REACTIONS.forEach((tr) => {
      const match = (reactionsList || []).find((r) => r.reaction_type === tr.type);
      const isMy = myReaction === tr.type;
      const count = match ? match.count : 0;

      if (count > 0 || isMy || tr.type === 'star') {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `reaction-pill ${isMy ? 'active' : ''}`;
        pill.title = `${tr.label} (${count})`;
        pill.innerHTML = `<span class="emoji">${tr.emoji}</span> <span class="count">${count}</span>`;
        pill.addEventListener('click', async () => {
          try {
            const res = await api.reactToPost(post.id, tr.type);
            post.my_reaction = res.my_reaction;
            post.reactions = res.reactions;
            renderReactions(res.reactions, res.my_reaction);
          } catch (err) {
            toast(err.message || 'Could not update reaction.', 'error');
          }
        });
        reactionsGroup.appendChild(pill);
      }
    });

    // Add reaction trigger popover
    const triggerWrap = document.createElement('div');
    triggerWrap.className = 'reaction-trigger-wrap';

    const triggerBtn = document.createElement('button');
    triggerBtn.type = 'button';
    triggerBtn.className = 'btn-reaction-trigger';
    triggerBtn.title = 'Add Reaction';
    triggerBtn.textContent = '＋';

    let popover = null;
    triggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (popover) {
        popover.remove();
        popover = null;
        return;
      }
      popover = document.createElement('div');
      popover.className = 'reaction-picker-popover';
      TECH_REACTIONS.forEach((tr) => {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.className = 'reaction-choice-btn';
        choice.textContent = tr.emoji;
        choice.title = tr.label;
        choice.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          popover.remove();
          popover = null;
          try {
            const res = await api.reactToPost(post.id, tr.type);
            post.my_reaction = res.my_reaction;
            post.reactions = res.reactions;
            renderReactions(res.reactions, res.my_reaction);
          } catch (err) {
            toast(err.message || 'Could not update reaction.', 'error');
          }
        });
        popover.appendChild(choice);
      });
      triggerWrap.appendChild(popover);
    });

    document.addEventListener('click', () => {
      if (popover) {
        popover.remove();
        popover = null;
      }
    });

    triggerWrap.appendChild(triggerBtn);
    reactionsGroup.appendChild(triggerWrap);
  }

  renderReactions(post.reactions || [], post.my_reaction);

  // Utility Actions (Bookmark & Share)
  const utilityGroup = document.createElement('div');
  utilityGroup.className = 'post-utility-actions';

  // Bookmark Button
  const bookmarkBtn = document.createElement('button');
  bookmarkBtn.type = 'button';
  bookmarkBtn.className = `btn-utility ${post.bookmarked_by_me ? 'active' : ''}`;
  bookmarkBtn.innerHTML = `<span>${post.bookmarked_by_me ? '★ Saved' : '☆ Save'}</span>`;
  bookmarkBtn.addEventListener('click', async () => {
    try {
      const res = await api.bookmarkPost(post.id);
      post.bookmarked_by_me = res.bookmarked;
      bookmarkBtn.classList.toggle('active', res.bookmarked);
      bookmarkBtn.innerHTML = `<span>${res.bookmarked ? '★ Saved' : '☆ Save'}</span>`;
      toast(res.message, 'success');
      if (currentTab === 'saved' && !res.bookmarked) {
        loadFeed();
      }
    } catch (err) {
      toast(err.message || 'Could not bookmark post.', 'error');
    }
  });

  // Share Button
  const shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.className = 'btn-utility';
  shareBtn.innerHTML = '<span>🔗 Share</span>';
  shareBtn.addEventListener('click', async () => {
    const permalink = `${window.location.origin}/profile.html?id=${post.user_id}`;
    try {
      await navigator.clipboard.writeText(permalink);
      toast('Permalink copied to clipboard!', 'success');
    } catch (e) {
      toast(permalink);
    }
  });

  utilityGroup.appendChild(bookmarkBtn);
  utilityGroup.appendChild(shareBtn);

  container.appendChild(reactionsGroup);
  container.appendChild(utilityGroup);
  return container;
}

/**
 * Interactive Developer Poll Component
 */
function renderPollComponent(post) {
  if (!post.poll) return document.createElement('div');
  const poll = post.poll;
  const container = document.createElement('div');
  container.className = 'poll-container';

  function updatePollView(updatedPoll) {
    container.innerHTML = `
      <div class="poll-question">${escapeHtml(updatedPoll.question)}</div>
      <div class="poll-options-list"></div>
      <div class="poll-footer-meta">
        <span>${updatedPoll.total_votes} builder vote${updatedPoll.total_votes === 1 ? '' : 's'}</span>
        <span>${updatedPoll.my_vote !== null ? '✓ You participated' : 'Select an option to cast vote'}</span>
      </div>
    `;

    const list = container.querySelector('.poll-options-list');
    (updatedPoll.options || []).forEach((opt, idx) => {
      const isMyChoice = updatedPoll.my_vote === idx;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `poll-option-btn ${isMyChoice ? 'my-choice' : ''}`;
      btn.innerHTML = `
        <div class="poll-progress-bg" style="width: ${opt.percentage}%"></div>
        <span class="poll-option-text">
          ${isMyChoice ? '✓ ' : ''}${escapeHtml(opt.text)}
        </span>
        <span class="poll-option-pct">${opt.percentage}% (${opt.count})</span>
      `;
      btn.addEventListener('click', async () => {
        try {
          const res = await api.votePoll(post.id, idx);
          post.poll = res.poll;
          updatePollView(res.poll);
          toast('Vote recorded!', 'success');
        } catch (err) {
          toast(err.message || 'Could not record vote.', 'error');
        }
      });
      list.appendChild(btn);
    });
  }

  updatePollView(poll);
  return container;
}

function renderComment(comment) {
  const el = document.createElement('div');
  el.className = 'comment';
  const authorName = comment.name || 'Anonymous';
  const avatarSrc = resolveAvatar(comment.avatar_url, authorName);
  el.innerHTML = `
    <img class="comment-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(authorName)}">
    <div class="comment-body">
      <div class="comment-header">
        <span class="comment-author">${escapeHtml(authorName)}</span>
        <span class="comment-time">${formatTime(comment.created_at)}</span>
      </div>
      <div class="comment-content">${formatContent(comment.content)}</div>
    </div>
  `;
  const img = el.querySelector('.comment-avatar');
  if (img) {
    img.addEventListener('error', () => {
      img.src = getFallbackAvatar(authorName);
    }, { once: true });
  }
  return el;
}

function renderCommentForm(postId, commentsList) {
  const form = document.createElement('form');
  form.className = 'comment-form';
  form.innerHTML = `
    <input type="text" placeholder="Write a reply or code review comment…" maxlength="${MAX_CHARS}">
    <button type="submit" class="btn btn-primary btn-sm">Reply ↵</button>
  `;
  const input = form.querySelector('input');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = input.value.trim();
    if (!content) return;
    try {
      const { comment } = await api.createComment(postId, { content });
      const user = api.getCurrentUser();
      comment.name = user ? user.name : 'You';
      comment.avatar_url = (user && user.avatar_url) || '';
      commentsList.prepend(renderComment(comment));
      input.value = '';
    } catch (err) {
      toast(err.message || 'Could not add comment.', 'error');
    }
  });

  return form;
}

function renderPost(post, user) {
  const el = document.createElement('article');
  el.className = 'post';

  const imageHtml = post.image_url
    ? `<img class="post-image" src="${escapeHtml(post.image_url)}" alt="Post image">`
    : '';

  const isOwn = user && post.user_id === user.id;
  const ownerActions = isOwn
    ? `<div class="post-owner-actions" style="display:flex; gap:6px; align-items:center;">
        <button type="button" class="btn btn-text btn-sm edit-post" data-id="${post.id}">Edit</button>
        <button type="button" class="btn btn-text btn-sm delete-post" data-id="${post.id}">Delete</button>
      </div>`
    : '';

  const authorName = post.name || 'Anonymous';
  const avatarSrc = resolveAvatar(post.avatar_url, authorName);

  el.innerHTML = `
    <div class="post-header">
      <div class="avatar-wrap">
        <img class="avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(authorName)}">
      </div>
      <div class="post-meta">
        <div class="post-author-row">
          <a href="profile.html?id=${post.user_id}" class="post-author">${escapeHtml(authorName)}</a>
          <span class="post-role-badge">${escapeHtml(post.status_text || 'Baithak Creator')}</span>
        </div>
        <div class="post-time">${formatTime(post.created_at)}</div>
      </div>
      ${ownerActions}
    </div>
    <div class="post-content">${formatContent(post.content)}</div>
    ${imageHtml}
    <div class="post-poll-slot"></div>
    <div class="post-actions"></div>
    <div class="comments-section">
      <h4>Discussion <span class="comment-count">(${post.comments ? post.comments.length : 0})</span></h4>
      <div class="comments-list"></div>
    </div>
  `;

  const avatarImg = el.querySelector('.avatar');
  if (avatarImg) {
    avatarImg.addEventListener('error', () => {
      avatarImg.src = getFallbackAvatar(authorName);
    }, { once: true });
  }

  // Attach Poll if present
  if (post.poll) {
    el.querySelector('.post-poll-slot').appendChild(renderPollComponent(post));
  }

  // Attach Reactions & Actions
  const actions = el.querySelector('.post-actions');
  actions.appendChild(createPostActionsComponent(post, user));

  if (isOwn) {
    const editBtn = el.querySelector('.edit-post');
    const contentEl = el.querySelector('.post-content');
    editBtn.addEventListener('click', () => {
      if (el.querySelector('.inline-post-editor')) return;
      contentEl.hidden = true;
      editBtn.disabled = true;

      const editor = document.createElement('div');
      editor.className = 'inline-post-editor';
      editor.style.marginTop = '8px';
      editor.style.marginBottom = '10px';

      const textarea = document.createElement('textarea');
      textarea.className = 'inline-edit-textarea';
      textarea.maxLength = MAX_CHARS;
      textarea.rows = 3;
      textarea.value = post.content || '';
      textarea.style.width = '100%';
      textarea.style.padding = '10px 12px';
      textarea.style.borderRadius = '8px';
      textarea.style.border = '1px solid var(--hairline-strong)';
      textarea.style.background = 'var(--surface-2)';
      textarea.style.color = 'var(--ink)';
      textarea.style.fontFamily = 'var(--font-sans)';
      textarea.style.fontSize = '0.95rem';
      textarea.style.resize = 'vertical';

      const actionsRow = document.createElement('div');
      actionsRow.style.display = 'flex';
      actionsRow.style.justifyContent = 'flex-end';
      actionsRow.style.gap = '8px';
      actionsRow.style.marginTop = '8px';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-text btn-sm';
      cancelBtn.textContent = 'Cancel';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary btn-sm';
      saveBtn.textContent = 'Save';

      const closeEditor = () => {
        editor.remove();
        contentEl.hidden = false;
        editBtn.disabled = false;
      };

      cancelBtn.addEventListener('click', closeEditor);
      saveBtn.addEventListener('click', async () => {
        const updatedText = textarea.value.trim();
        if (!updatedText) {
          toast('Post content cannot be empty.', 'error');
          return;
        }
        saveBtn.disabled = true;
        try {
          const res = await api.updatePost(post.id, updatedText);
          post.content = (res && res.post && res.post.content) ? res.post.content : updatedText;
          contentEl.innerHTML = formatContent(post.content);
          closeEditor();
          toast('Post updated.', 'success');
        } catch (err) {
          saveBtn.disabled = false;
          toast(err.message || 'Could not update post.', 'error');
        }
      });

      actionsRow.appendChild(cancelBtn);
      actionsRow.appendChild(saveBtn);
      editor.appendChild(textarea);
      editor.appendChild(actionsRow);
      contentEl.after(editor);
      textarea.focus();
    });

    const del = el.querySelector('.delete-post');
    del.addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      try {
        await api.deletePost(post.id);
        el.remove();
        const remaining = postsContainer.querySelectorAll('.post');
        if (remaining.length === 0) emptyFeed.hidden = false;
        toast('Transmission deleted.', 'success');
      } catch (err) {
        toast(err.message || 'Could not delete post.', 'error');
      }
    });
  }

  const commentsList = el.querySelector('.comments-list');
  const commentForm = renderCommentForm(post.id, commentsList);
  el.querySelector('.comments-section').appendChild(commentForm);

  if (post.comments) {
    post.comments.forEach((c) => {
      commentsList.appendChild(renderComment(c));
    });
  }

  return el;
}

export async function loadFeed() {
  if (!api.getToken()) {
    postsContainer.innerHTML = `
      <div class="rail-card" style="text-align:center; padding:32px 24px;">
        <h3 class="rail-title" style="font-size:1.3rem; margin-bottom:8px;">Swagat hai Baithak pe! ☕</h3>
        <p style="color:var(--ink-muted); margin-bottom:18px;">
          Sign in to read chai-time discussions, vote in polls, and share your updates.
        </p>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          <button type="button" id="quick-demo-enter" class="btn btn-primary">☕ 1-Click Demo as Aarav Sharma</button>
          <a href="login.html" class="btn btn-outline">Sign in / Join</a>
        </div>
      </div>
    `;
    emptyFeed.hidden = true;
    document.getElementById('quick-demo-enter')?.addEventListener('click', async () => {
      try {
        const { user, token } = await api.login({ email: 'aarav@baithak.in', password: 'password123' });
        api.setAuth(user, token);
        window.location.reload();
      } catch (err) {
        toast(err.message || 'Demo login failed', 'error');
      }
    });
    return;
  }

  try {
    let posts = [];
    if (searchQuery) {
      const res = await api.searchPosts(searchQuery);
      posts = res.posts || [];
    } else if (currentTab === 'saved') {
      const res = await api.getBookmarks();
      posts = res.posts || [];
    } else if (currentTab === 'feed') {
      const res = await api.getFeed();
      posts = res.posts || [];
    } else {
      const res = await api.getExploreFeed();
      posts = res.posts || [];
    }

    if (activeTopic) {
      const q = activeTopic.toLowerCase();
      posts = posts.filter((p) => (p.content || '').toLowerCase().includes(q));
    }

    postsContainer.innerHTML = '';
    if (posts.length === 0) {
      emptyFeed.textContent = searchQuery
        ? `No posts matching "${searchQuery}" yet.`
        : currentTab === 'saved'
          ? 'No saved posts yet. Click "☆ Save" on any post to bookmark it here.'
          : activeTopic
            ? `No posts matching "${activeTopic}" yet.`
            : 'Abhi yahan shanti hai — follow a creator on the right or share your first post above!';
      emptyFeed.hidden = false;
      return;
    }
    emptyFeed.hidden = true;
    const user = api.getCurrentUser();
    posts.forEach((p) => {
      postsContainer.appendChild(renderPost(p, user));
    });
  } catch (err) {
    console.error('Feed error:', err);
    postsContainer.innerHTML = `<p class="empty-state">Could not load feed: ${err.message}</p>`;
    emptyFeed.hidden = false;
  }
}

async function loadSuggestions() {
  if (!suggestionsList) return;
  if (!api.getToken()) {
    suggestionsList.innerHTML = '<p style="font-size:0.86rem; color:var(--ink-subtle);">Sign in to discover Indian creators.</p>';
    return;
  }
  try {
    const { users } = await api.getSuggestions();
    if (!users || users.length === 0) {
      suggestionsList.innerHTML = '<p style="font-size:0.86rem; color:var(--ink-subtle);">You are following everyone in Baithak! 🎉</p>';
      return;
    }
    suggestionsList.innerHTML = '';
    users.forEach((u) => {
      const row = document.createElement('div');
      row.className = 'suggestion-item';

      const info = document.createElement('a');
      info.href = `profile.html?id=${u.id}`;
      info.className = 'suggestion-user';

      const img = document.createElement('img');
      img.src = resolveAvatar(u.avatar_url, u.name);
      img.alt = u.name;
      img.onerror = () => {
        img.src = getFallbackAvatar(u.name);
        img.onerror = null;
      };

      const textWrap = document.createElement('div');
      textWrap.style.minWidth = '0';
      const nameEl = document.createElement('span');
      nameEl.className = 'suggestion-name';
      nameEl.textContent = u.name;
      const statusEl = document.createElement('span');
      statusEl.className = 'suggestion-status';
      statusEl.textContent = u.status_text || 'Baithak Creator';
      textWrap.appendChild(nameEl);
      textWrap.appendChild(statusEl);
      info.appendChild(img);
      info.appendChild(textWrap);

      const followBtn = document.createElement('button');
      followBtn.type = 'button';
      followBtn.className = 'btn btn-outline btn-sm';
      followBtn.textContent = 'Follow';
      followBtn.addEventListener('click', async () => {
        try {
          await api.followUser(u.id);
          followBtn.textContent = 'Following';
          followBtn.disabled = true;
          toast(`Now following ${u.name}!`, 'success');
          if (currentTab === 'feed') loadFeed();
        } catch (err) {
          toast(err.message || 'Could not follow user', 'error');
        }
      });

      row.appendChild(info);
      row.appendChild(followBtn);
      suggestionsList.appendChild(row);
    });
  } catch (err) {
    suggestionsList.innerHTML = '<p style="font-size:0.86rem; color:var(--ink-subtle);">Could not load suggestions.</p>';
  }
}

export function switchFeedTab(tab) {
  currentTab = tab;
  if (tabExplore) tabExplore.classList.toggle('active', tab === 'explore');
  if (tabFeed) tabFeed.classList.toggle('active', tab === 'feed');
  if (tabSaved) tabSaved.classList.toggle('active', tab === 'saved');

  document.getElementById('rail-explore')?.classList.toggle('active', tab === 'explore');
  document.getElementById('rail-following')?.classList.toggle('active', tab === 'feed');
  document.getElementById('rail-saved')?.classList.toggle('active', tab === 'saved');
  loadFeed();
}
window.switchFeedTab = switchFeedTab;

async function handleComposer(e) {
  e.preventDefault();
  const content = composerInput.value.trim();

  // Check if poll is filled
  let pollData = null;
  const pollQ = document.getElementById('poll-question');
  const pollO1 = document.getElementById('poll-opt-1');
  const pollO2 = document.getElementById('poll-opt-2');
  const pollO3 = document.getElementById('poll-opt-3');

  if (pollQ && pollQ.value.trim() && pollO1 && pollO1.value.trim() && pollO2 && pollO2.value.trim()) {
    const opts = [pollO1.value.trim(), pollO2.value.trim()];
    if (pollO3 && pollO3.value.trim()) opts.push(pollO3.value.trim());
    pollData = {
      question: pollQ.value.trim(),
      options: opts,
    };
  }

  if (!content && !previewImageUrl && !pollData) {
    toast('Write a post, attach an image, or create a poll.', 'error');
    return;
  }

  try {
    const formData = new FormData();
    formData.append('content', content || (pollData ? pollData.question : 'New Transmission'));
    if (previewImageUrl && imageInput && imageInput.files[0]) {
      formData.append('image', imageInput.files[0]);
    }
    if (pollData) {
      formData.append('poll_data', JSON.stringify(pollData));
    }

    await api.createPost(formData);
    composerInput.value = '';
    composerInput.dispatchEvent(new Event('input'));
    previewImageUrl = null;
    const preview = document.getElementById('image-preview');
    if (preview) preview.innerHTML = '';
    if (imageInput) imageInput.value = '';
    if (pollComposer) {
      pollComposer.hidden = true;
      if (pollQ) pollQ.value = '';
      if (pollO1) pollO1.value = '';
      if (pollO2) pollO2.value = '';
      if (pollO3) pollO3.value = '';
    }
    await loadFeed();
    toast('Transmission deployed to network.', 'success');
  } catch (err) {
    toast(err.message || 'Could not create post.', 'error');
  }
}

function initComposerExtras() {
  if (togglePollBtn && pollComposer) {
    togglePollBtn.addEventListener('click', () => {
      pollComposer.hidden = !pollComposer.hidden;
      if (!pollComposer.hidden) {
        document.getElementById('poll-question')?.focus();
      }
    });
  }

  if (tabExplore) tabExplore.addEventListener('click', () => switchFeedTab('explore'));
  if (tabFeed) tabFeed.addEventListener('click', () => switchFeedTab('feed'));
  if (tabSaved) tabSaved.addEventListener('click', () => switchFeedTab('saved'));

  document.getElementById('rail-explore')?.addEventListener('click', () => switchFeedTab('explore'));
  document.getElementById('rail-following')?.addEventListener('click', () => switchFeedTab('feed'));
  document.getElementById('rail-saved')?.addEventListener('click', () => switchFeedTab('saved'));
  document.getElementById('rail-profile')?.addEventListener('click', () => {
    const user = api.getCurrentUser();
    window.location.href = user ? `profile.html?id=${user.id}` : 'login.html';
  });

  document.querySelectorAll('.topic-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const topic = chip.dataset.topic;
      activeTopic = activeTopic === topic ? null : topic;
      document.querySelectorAll('.topic-chip').forEach((c) => {
        c.style.background = c.dataset.topic === activeTopic ? 'var(--primary-soft)' : '';
        c.style.color = c.dataset.topic === activeTopic ? 'var(--primary)' : '';
      });
      loadFeed();
    });
  });

  if (feedSearchInput) {
    feedSearchInput.addEventListener('input', () => {
      const val = feedSearchInput.value.trim();
      if (feedSearchClear) feedSearchClear.hidden = !val;
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        searchQuery = val;
        loadFeed();
      }, 250);
    });
  }

  if (feedSearchClear && feedSearchInput) {
    feedSearchClear.addEventListener('click', () => {
      feedSearchInput.value = '';
      feedSearchClear.hidden = true;
      searchQuery = '';
      loadFeed();
    });
  }

  // Check URL params for ?tab=saved
  const params = new URLSearchParams(window.location.search);
  if (params.get('tab') === 'saved') {
    switchFeedTab('saved');
  }
}

function initImagePreview() {
  if (!imageInput) return;
  imageInput.addEventListener('change', () => {
    const file = imageInput.files[0];
    const preview = document.getElementById('image-preview');
    if (!file) {
      if (preview) preview.innerHTML = '';
      previewImageUrl = null;
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      previewImageUrl = e.target.result;
      if (preview) {
        preview.innerHTML = `<img src="${previewImageUrl}" style="max-width:100%;border-radius:6px;margin-top:8px;border:1px solid var(--hairline);">`;
      }
    };
    reader.readAsDataURL(file);
  });

  const addImageBtn = document.getElementById('add-image-btn');
  if (addImageBtn) {
    addImageBtn.addEventListener('click', () => imageInput.click());
  }
}

function initCharCount() {
  if (!composerInput || !charCount) return;
  composerInput.addEventListener('input', () => {
    const remaining = MAX_CHARS - composerInput.value.length;
    charCount.textContent = `${remaining} characters left`;
    charCount.style.color = remaining < 20 ? 'var(--danger)' : 'var(--ink-subtle)';
  });
}

export function initFeed() {
  initAuthNav();
  initCommandPalette();
  initCharCount();
  initImagePreview();
  initComposerExtras();
  if (composerForm) composerForm.addEventListener('submit', handleComposer);
  loadFeed();
  loadSuggestions();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFeed);
  } else {
    initFeed();
  }
}
