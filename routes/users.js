const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Avatar upload config
const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
const avatarStorage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'avatar-' + unique + ext);
  },
});
const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  },
});

// Calculate a user's Chai Score: posts_count * 5 + reactions_received * 2
function getChaiScore(userId) {
  const postsRow = db.prepare('SELECT COUNT(*) AS count FROM posts WHERE user_id = ?').get(userId);
  const reactionsRow = db.prepare(
    `SELECT COUNT(*) AS count
     FROM post_likes pl
     JOIN posts p ON p.id = pl.post_id
     WHERE p.user_id = ?`
  ).get(userId);
  const postsCount = postsRow ? postsRow.count : 0;
  const reactionsReceived = reactionsRow ? reactionsRow.count : 0;
  return postsCount * 5 + reactionsReceived * 2;
}

// Get the authenticated user's own profile
router.get('/me/profile', authenticateToken, (req, res) => {
  try {
    const user = db.prepare(
      'SELECT id, name, email, bio, avatar_url, tech_stack, status_text, created_at FROM users WHERE id = ?'
    ).get(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: { ...user, chai_score: getChaiScore(user.id) } });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user's tech stack tags
router.patch('/me/tech-stack', authenticateToken, (req, res) => {
  try {
    const tech_stack = (req.body.tech_stack || '').trim();
    db.prepare('UPDATE users SET tech_stack = ? WHERE id = ?').run(tech_stack, req.user.id);
    res.json({ message: 'Tech stack updated', tech_stack });
  } catch (err) {
    console.error('Update tech stack error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user's custom status
router.patch('/me/status', authenticateToken, (req, res) => {
  try {
    const status_text = (req.body.status_text || '').trim();
    db.prepare('UPDATE users SET status_text = ? WHERE id = ?').run(status_text, req.user.id);
    res.json({ message: 'Status updated', status_text });
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user activity for heatmap (last 30 days)
router.get('/:id/activity', (req, res) => {
  try {
    const userId = req.params.id;
    const postActivity = db.prepare(`
      SELECT strftime('%Y-%m-%d', created_at) AS date, COUNT(*) AS count
      FROM posts
      WHERE user_id = ? AND created_at >= datetime('now', '-30 days')
      GROUP BY date
    `).all(userId);

    const commentActivity = db.prepare(`
      SELECT strftime('%Y-%m-%d', created_at) AS date, COUNT(*) AS count
      FROM comments
      WHERE user_id = ? AND created_at >= datetime('now', '-30 days')
      GROUP BY date
    `).all(userId);

    const map = {};
    postActivity.forEach(a => { map[a.date] = (map[a.date] || 0) + a.count; });
    commentActivity.forEach(a => { map[a.date] = (map[a.date] || 0) + a.count; });

    res.json({ activity: map });
  } catch (err) {
    console.error('Activity error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search users by name or email
router.get('/search', authenticateToken, (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ users: [] });
    }

    const like = '%' + q + '%';
    const users = db.prepare(
      `SELECT id, name, email, avatar_url
       FROM users
       WHERE (name LIKE ? OR email LIKE ?)
         AND id <> ?
       LIMIT 10`
    ).all(like, like, req.user.id);

    res.json({ users });
  } catch (err) {
    console.error('Search users error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Suggested creators to follow (excluding current user & already followed)
router.get('/suggestions', authenticateToken, (req, res) => {
  try {
    const users = db.prepare(
      `SELECT u.id, u.name, u.email, u.bio, u.avatar_url, u.status_text, u.tech_stack,
              (SELECT COUNT(*) FROM followers f WHERE f.following_id = u.id) AS followers_count
       FROM users u
       WHERE u.id <> ?
         AND u.id NOT IN (
           SELECT following_id FROM followers WHERE follower_id = ?
         )
       ORDER BY followers_count DESC, u.id ASC
       LIMIT 5`
    ).all(req.user.id, req.user.id);

    res.json({ users });
  } catch (err) {
    console.error('Suggestions error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a user's profile by id
router.get('/:id', (req, res) => {
  try {
    const user = db.prepare(
      'SELECT id, name, email, bio, avatar_url, tech_stack, status_text, created_at FROM users WHERE id = ?'
    ).get(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: { ...user, chai_score: getChaiScore(user.id) } });
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Follow a user
router.post('/:id/follow', authenticateToken, (req, res) => {
  try {
    const followingId = parseInt(req.params.id, 10);
    const followerId = req.user.id;

    if (followerId === followingId) {
      return res.status(400).json({ error: 'You cannot follow yourself' });
    }

    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(followingId);
    if (!target) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existing = db.prepare(
      'SELECT id FROM followers WHERE follower_id = ? AND following_id = ?'
    ).get(followerId, followingId);

    if (existing) {
      return res.status(400).json({ error: 'Already following this user' });
    }

    const insert = db.prepare(
      'INSERT INTO followers (follower_id, following_id) VALUES (?, ?)'
    ).run(followerId, followingId);

    // Create notification
    db.prepare(
      'INSERT INTO notifications (user_id, actor_id, type, created_at) VALUES (?, ?, ?, datetime(\'now\'))'
    ).run(followingId, followerId, 'follow');

    res.json({ message: 'Now following this user' });
  } catch (err) {
    console.error('Follow error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Unfollow a user
router.delete('/:id/follow', authenticateToken, (req, res) => {
  try {
    const followingId = parseInt(req.params.id, 10);
    const followerId = req.user.id;

    const result = db.prepare(
      'DELETE FROM followers WHERE follower_id = ? AND following_id = ?'
    ).run(followerId, followingId);

    if (result.changes === 0) {
      return res.status(400).json({ error: 'You are not following this user' });
    }

    res.json({ message: 'Unfollowed this user' });
  } catch (err) {
    console.error('Unfollow error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a user's followers
router.get('/:id/followers', (req, res) => {
  try {
    const followers = db.prepare(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.created_at
       FROM followers f
       JOIN users u ON u.id = f.follower_id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC`
    ).all(req.params.id);

    res.json({ followers });
  } catch (err) {
    console.error('Get followers error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get who a user is following
router.get('/:id/following', (req, res) => {
  try {
    const following = db.prepare(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.created_at
       FROM followers f
       JOIN users u ON u.id = f.following_id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC`
    ).all(req.params.id);

    res.json({ following });
  } catch (err) {
    console.error('Get following error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update the authenticated user's bio
router.patch('/me/bio', authenticateToken, (req, res) => {
  try {
    const { bio } = req.body;
    if (bio === undefined || bio === null) {
      return res.status(400).json({ error: 'Bio is required' });
    }
    db.prepare('UPDATE users SET bio = ? WHERE id = ?').run(bio.trim(), req.user.id);
    res.json({ message: 'Bio updated', bio: bio.trim() });
  } catch (err) {
    console.error('Update bio error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update the authenticated user's avatar
router.post('/me/avatar', authenticateToken, uploadAvatar.single('avatar'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No avatar file provided' });
    }
    const avatar_url = '/uploads/' + req.file.filename;
    db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(avatar_url, req.user.id);
    res.json({ message: 'Avatar updated', avatar_url });
  } catch (err) {
    console.error('Update avatar error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Check if the authenticated user follows another user
router.get('/:id/follow-status', authenticateToken, (req, res) => {
  try {
    const followingId = parseInt(req.params.id, 10);
    const followerId = req.user.id;

    const status = db.prepare(
      'SELECT id FROM followers WHERE follower_id = ? AND following_id = ?'
    ).get(followerId, followingId);

    res.json({ following: !!status });
  } catch (err) {
    console.error('Follow status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search users by name or email
router.get('/search', authenticateToken, (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ users: [] });
    }

    const like = '%' + q + '%';
    const users = db.prepare(
      `SELECT id, name, email, avatar_url
       FROM users
       WHERE (name LIKE ? OR email LIKE ?)
         AND id <> ?
       LIMIT 10`
    ).all(like, like, req.user.id);

    res.json({ users });
  } catch (err) {
    console.error('Search users error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
