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
const tabFeed = document.getElementById('tab-feed');
const tabSaved = document.getElementById('tab-saved');

const MAX_CHARS = 280;
let previewImageUrl = null;
let currentTab = 'feed'; // 'feed' | 'saved'

const TECH_REACTIONS = [
  { type: 'star', emoji: '⭐', label: 'Star' },
  { type: 'rocket', emoji: '🚀', label: 'Rocket' },
  { type: 'fire', emoji: '🔥', label: 'Fire' },
  { type: 'insight', emoji: '💡', label: 'Insight' },
  { type: 'bug', emoji: '🐛', label: 'Bug' },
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
    <img class="comment-avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(authorName)}" onerror="this.src=window.getFallbackAvatar('${escapeHtml(authorName)}'); this.onerror=null;">
    <div class="comment-body">
      <div class="comment-header">
        <span class="comment-author">${escapeHtml(authorName)}</span>
        <span class="comment-time">${formatTime(comment.created_at)}</span>
      </div>
      <div class="comment-content">${formatContent(comment.content)}</div>
    </div>
  `;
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
  const delBtn = isOwn
    ? `<button class="btn btn-text btn-sm delete-post" data-id="${post.id}">Delete</button>`
    : '';

  const authorName = post.name || 'Anonymous';
  const avatarSrc = resolveAvatar(post.avatar_url, authorName);

  el.innerHTML = `
    <div class="post-header">
      <div class="avatar-wrap">
        <img class="avatar" src="${escapeHtml(avatarSrc)}" alt="${escapeHtml(authorName)}" onerror="this.src=window.getFallbackAvatar('${escapeHtml(authorName)}'); this.onerror=null;">
      </div>
      <div class="post-meta">
        <div class="post-author-row">
          <a href="profile.html?id=${post.user_id}" class="post-author">${escapeHtml(authorName)}</a>
          <span class="post-role-badge">${escapeHtml(authorName.includes('Rivera') ? 'DESIGN ARCHITECT' : authorName.includes('Chen') ? 'INFRA ENGINEER' : authorName.includes('Lee') ? 'CREATIVE TECH' : 'ENGINEER')}</span>
        </div>
        <div class="post-time">${formatTime(post.created_at)}</div>
      </div>
      ${delBtn}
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

  // Attach Poll if present
  if (post.poll) {
    el.querySelector('.post-poll-slot').appendChild(renderPollComponent(post));
  }

  // Attach Reactions & Actions
  const actions = el.querySelector('.post-actions');
  actions.appendChild(createPostActionsComponent(post, user));

  if (isOwn) {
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
  try {
    let posts = [];
    if (currentTab === 'saved') {
      const res = await api.getBookmarks();
      posts = res.posts || [];
    } else {
      const res = await api.getFeed();
      posts = res.posts || [];
    }

    postsContainer.innerHTML = '';
    if (posts.length === 0) {
      emptyFeed.textContent = currentTab === 'saved'
        ? 'No saved bookmarks yet. Click "☆ Save" on any transmission to store it here.'
        : 'Your feed is empty. Follow some developers and their posts will appear here.';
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

export function switchFeedTab(tab) {
  currentTab = tab;
  if (tabFeed) tabFeed.classList.toggle('active', tab === 'feed');
  if (tabSaved) tabSaved.classList.toggle('active', tab === 'saved');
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

  if (tabFeed) tabFeed.addEventListener('click', () => switchFeedTab('feed'));
  if (tabSaved) tabSaved.addEventListener('click', () => switchFeedTab('saved'));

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
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFeed);
  } else {
    initFeed();
  }
}
