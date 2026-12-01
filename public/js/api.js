/* Shared API helper. Reads the JWT from localStorage and sends it on every
   authenticated request. Throws on non-ok responses so callers can catch. */
const API_BASE = '';

function getToken() {
  return localStorage.getItem('token');
}

function setAuth(user, token) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch (e) {
    return null;
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  let bodyPayload = body;

  if (body instanceof FormData) {
    // Let the browser set the content-type with boundary
    bodyPayload = body;
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    bodyPayload = JSON.stringify(body);
  }
  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { method, headers, body: bodyPayload });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.error || message;
    } catch (e) {
      // ignore
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  if (res.status === 204) return null;
  return res.json();
}

/* Auth */
export const api = {
  register: (data) => request('/api/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/api/auth/login', { method: 'POST', body: data }),
  me: () => request('/api/auth/me'),

  /* Users */
  getUser: (id) => request(`/api/users/${id}`),
  getProfile: () => request('/api/users/me/profile'),
  getSuggestions: () => request('/api/users/suggestions'),
  followUser: (id) => request(`/api/users/${id}/follow`, { method: 'POST' }),
  unfollowUser: (id) => request(`/api/users/${id}/follow`, { method: 'DELETE' }),
  getFollowers: (id) => request(`/api/users/${id}/followers`),
  getFollowing: (id) => request(`/api/users/${id}/following`),
  getFollowStatus: (id) => request(`/api/users/${id}/follow-status`),
  searchUsers: (q) => request(`/api/users/search?q=${encodeURIComponent(q)}`),

  /* Posts */
  getExploreFeed: () => request('/api/posts/explore'),
  getFeed: () => request('/api/posts/feed'),
  createPost: (data) => request('/api/posts', { method: 'POST', body: data }),
  getPost: (id) => request(`/api/posts/${id}`),
  getUserPosts: (userId) => request(`/api/posts/user/${userId}`),
  updatePost: (id, content) => request(`/api/posts/${id}`, { method: 'PATCH', body: { content } }),
  searchPosts: (q) => request(`/api/posts/search?q=${encodeURIComponent(q)}`),
  deletePost: (id) => request(`/api/posts/${id}`, { method: 'DELETE' }),

  /* Comments */
  getComments: (postId) => request(`/api/posts/${postId}/comments`),
  createComment: (postId, data) =>
    request(`/api/posts/${postId}/comments`, { method: 'POST', body: data }),
  deleteComment: (id) =>
    request(`/api/comments/${id}`, { method: 'DELETE' }),

  /* Reactions */
  likePost: (postId) => request(`/api/posts/${postId}/like`, { method: 'POST' }),
  reactToPost: (postId, reaction) => request(`/api/posts/${postId}/like`, { method: 'POST', body: { reaction } }),
  unlikePost: (postId) => request(`/api/posts/${postId}/like`, { method: 'DELETE' }),
  getLikeStatus: (postId) => request(`/api/posts/${postId}/like/status`),

  /* Bookmarks */
  bookmarkPost: (postId) => request(`/api/posts/${postId}/bookmark`, { method: 'POST' }),
  getBookmarks: () => request('/api/posts/bookmarks/saved'),

  /* Polls */
  votePoll: (postId, optionIndex) => request(`/api/posts/${postId}/poll/vote`, { method: 'POST', body: { option_index: optionIndex } }),

  /* Tech Profile Enhancements */
  updateTechStack: (techStack) => request('/api/users/me/tech-stack', { method: 'PATCH', body: { tech_stack: techStack } }),
  updateStatus: (statusText) => request('/api/users/me/status', { method: 'PATCH', body: { status_text: statusText } }),
  getActivityHeatmap: (userId) => request(`/api/users/${userId}/activity`),

  /* Notifications */
  getNotifications: () => request('/api/notifications'),
  markNotificationRead: (id) =>
    request(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  getUnreadCount: () => request('/api/notifications/unread-count'),

  setAuth,
  clearAuth,
  getCurrentUser,
  getToken,
};
