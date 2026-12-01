const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for image uploads
const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, 'post-' + unique + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error('Only image files (jpg, jpeg, png, gif, webp) are allowed'));
    }
    cb(null, true);
  },
});

/**
 * Batch-enrich posts with likes, reactions, bookmarks, poll results, and recent comments
 * to avoid N+1 database queries across feed, explore, and bookmark endpoints.
 */
function enrichPosts(posts, userId) {
  if (!posts || posts.length === 0) return [];

  const postIds = posts.map(p => p.id);
  const placeholders = postIds.map(() => '?').join(', ');

  // 1. Batch reaction counts per post
  const allReactions = db.prepare(
    `SELECT post_id, reaction_type, COUNT(*) AS count
     FROM post_likes
     WHERE post_id IN (${placeholders})
     GROUP BY post_id, reaction_type`
  ).all(...postIds);

  // 2. Batch current user's reactions
  const myReactions = userId
    ? db.prepare(
        `SELECT post_id, reaction_type
         FROM post_likes
         WHERE user_id = ? AND post_id IN (${placeholders})`
      ).all(userId, ...postIds)
    : [];

  // 3. Batch current user's bookmarks
  const myBookmarks = userId
    ? db.prepare(
        `SELECT post_id
         FROM bookmarks
         WHERE user_id = ? AND post_id IN (${placeholders})`
      ).all(userId, ...postIds)
    : [];

  // 4. Batch poll votes
  const allPollVotes = db.prepare(
    `SELECT post_id, option_index, COUNT(*) AS count
     FROM poll_votes
     WHERE post_id IN (${placeholders})
     GROUP BY post_id, option_index`
  ).all(...postIds);

  const myPollVotes = userId
    ? db.prepare(
        `SELECT post_id, option_index
         FROM poll_votes
         WHERE user_id = ? AND post_id IN (${placeholders})`
      ).all(userId, ...postIds)
    : [];

  // 5. Batch recent comments (top 5 per post)
  const allComments = db.prepare(
    `SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.name, u.avatar_url
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.post_id IN (${placeholders})
     ORDER BY c.created_at DESC`
  ).all(...postIds);

  // Index by post_id in memory
  const reactionsByPost = new Map();
  const likeCountByPost = new Map();
  for (const r of allReactions) {
    if (!reactionsByPost.has(r.post_id)) reactionsByPost.set(r.post_id, []);
    reactionsByPost.get(r.post_id).push({ reaction_type: r.reaction_type, count: r.count });
    likeCountByPost.set(r.post_id, (likeCountByPost.get(r.post_id) || 0) + r.count);
  }

  const myReactionMap = new Map(myReactions.map(r => [r.post_id, r.reaction_type]));
  const myBookmarkSet = new Set(myBookmarks.map(b => b.post_id));

  const pollVotesByPost = new Map();
  for (const v of allPollVotes) {
    if (!pollVotesByPost.has(v.post_id)) pollVotesByPost.set(v.post_id, []);
    pollVotesByPost.get(v.post_id).push(v);
  }
  const myPollVoteMap = new Map(myPollVotes.map(v => [v.post_id, v.option_index]));

  const commentsByPost = new Map();
  for (const c of allComments) {
    if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, []);
    const list = commentsByPost.get(c.post_id);
    if (list.length < 5) list.push(c);
  }

  return posts.map(post => {
    let poll = null;
    if (post.poll_data) {
      try {
        const rawPoll = typeof post.poll_data === 'string' ? JSON.parse(post.poll_data) : post.poll_data;
        const votes = pollVotesByPost.get(post.id) || [];
        const totalVotes = votes.reduce((acc, v) => acc + v.count, 0);
        const myVote = myPollVoteMap.has(post.id) ? myPollVoteMap.get(post.id) : null;

        const optionsWithVotes = (rawPoll.options || []).map((opt, idx) => {
          const vObj = votes.find(v => v.option_index === idx);
          const count = vObj ? vObj.count : 0;
          const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          return { text: opt, count, percentage: pct };
        });

        poll = {
          question: rawPoll.question,
          options: optionsWithVotes,
          total_votes: totalVotes,
          my_vote: myVote,
        };
      } catch (e) {
        poll = null;
      }
    }

    const myReaction = myReactionMap.get(post.id) || null;
    return {
      ...post,
      like_count: likeCountByPost.get(post.id) || 0,
      liked_by_me: !!myReaction,
      my_reaction: myReaction,
      reactions: reactionsByPost.get(post.id) || [],
      bookmarked_by_me: myBookmarkSet.has(post.id),
      poll,
      comments: commentsByPost.get(post.id) || [],
    };
  });
}

// Get explore feed: all community posts (works for discovery & new users)
router.get('/explore', authenticateToken, (req, res) => {
  try {
    const posts = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.poll_data, p.created_at,
              u.name, u.avatar_url, u.status_text
       FROM posts p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT 50`
    ).all();

    res.json({ posts: enrichPosts(posts, req.user.id) });
  } catch (err) {
    console.error('Explore feed error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get feed: posts from people the authenticated user follows, plus their own posts
router.get('/feed', authenticateToken, (req, res) => {
  try {
    const userId = req.user.id;

    const posts = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.poll_data, p.created_at,
              u.name, u.avatar_url, u.status_text
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = ?
          OR p.user_id IN (
            SELECT f.following_id FROM followers f WHERE f.follower_id = ?
          )
       ORDER BY p.created_at DESC`
    ).all(userId, userId);

    res.json({ posts: enrichPosts(posts, userId) });
  } catch (err) {
    console.error('Feed error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search posts by content or author name
router.get('/search', authenticateToken, (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.json({ posts: [] });
    }

    const like = '%' + q + '%';
    const posts = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.poll_data, p.created_at,
              u.name, u.avatar_url, u.status_text
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.content LIKE ? OR u.name LIKE ?
       ORDER BY p.created_at DESC
       LIMIT 50`
    ).all(like, like);

    res.json({ posts: enrichPosts(posts, req.user.id) });
  } catch (err) {
    console.error('Search posts error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a post (with optional image upload and poll data)
router.post('/', authenticateToken, upload.single('image'), (req, res) => {
  try {
    const { content, poll_data } = req.body;
    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Post content is required' });
    }

    const image_url = req.file ? '/uploads/' + req.file.filename : '';
    let parsedPoll = '';
    if (poll_data) {
      parsedPoll = typeof poll_data === 'string' ? poll_data : JSON.stringify(poll_data);
    }

    const result = db.prepare(
      'INSERT INTO posts (user_id, content, image_url, poll_data) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, content.trim(), image_url, parsedPoll);

    const postId = result.lastInsertRowid;

    // Notify followers
    const followers = db.prepare(
      'SELECT follower_id FROM followers WHERE following_id = ?'
    ).all(req.user.id);

    const insNotif = db.prepare(
      "INSERT INTO notifications (user_id, actor_id, type, post_id, created_at) VALUES (?, ?, ?, ?, datetime('now'))"
    );
    followers.forEach(f => {
      insNotif.run(f.follower_id, req.user.id, 'post', postId);
    });

    const post = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.poll_data, p.created_at, u.name, u.avatar_url
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    ).get(postId);

    res.status(201).json({ post });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Vote in a poll
router.post('/:id/poll/vote', authenticateToken, (req, res) => {
  try {
    const { option_index } = req.body;
    if (option_index === undefined || option_index === null) {
      return res.status(400).json({ error: 'option_index is required' });
    }

    const post = db.prepare('SELECT id, poll_data FROM posts WHERE id = ?').get(req.params.id);
    if (!post || !post.poll_data) {
      return res.status(404).json({ error: 'Poll not found on this post' });
    }

    const rawPoll = typeof post.poll_data === 'string' ? JSON.parse(post.poll_data) : post.poll_data;
    if (option_index < 0 || option_index >= (rawPoll.options || []).length) {
      return res.status(400).json({ error: 'Invalid option index' });
    }

    // Insert or replace vote
    db.prepare(`
      INSERT INTO poll_votes (post_id, user_id, option_index)
      VALUES (?, ?, ?)
      ON CONFLICT(post_id, user_id) DO UPDATE SET option_index = excluded.option_index
    `).run(req.params.id, req.user.id, option_index);

    const votes = db.prepare(
      'SELECT option_index, COUNT(*) as count FROM poll_votes WHERE post_id = ? GROUP BY option_index'
    ).all(req.params.id);
    const totalVotes = votes.reduce((acc, v) => acc + v.count, 0);

    const optionsWithVotes = (rawPoll.options || []).map((opt, idx) => {
      const vObj = votes.find(v => v.option_index === idx);
      const count = vObj ? vObj.count : 0;
      const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
      return { text: opt, count, percentage: pct };
    });

    res.json({
      poll: {
        question: rawPoll.question,
        options: optionsWithVotes,
        total_votes: totalVotes,
        my_vote: option_index,
      },
    });
  } catch (err) {
    console.error('Poll vote error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Toggle bookmark on a post
router.post('/:id/bookmark', authenticateToken, (req, res) => {
  try {
    const existing = db.prepare(
      'SELECT id FROM bookmarks WHERE post_id = ? AND user_id = ?'
    ).get(req.params.id, req.user.id);

    if (existing) {
      db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existing.id);
      return res.json({ bookmarked: false, message: 'Removed from bookmarks' });
    } else {
      db.prepare('INSERT INTO bookmarks (post_id, user_id) VALUES (?, ?)').run(req.params.id, req.user.id);
      return res.json({ bookmarked: true, message: 'Saved to bookmarks' });
    }
  } catch (err) {
    console.error('Bookmark error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user bookmarks
router.get('/bookmarks/saved', authenticateToken, (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT p.id, p.user_id, p.content, p.image_url, p.poll_data, p.created_at,
             u.name, u.avatar_url, u.status_text
      FROM bookmarks b
      JOIN posts p ON p.id = b.post_id
      JOIN users u ON u.id = p.user_id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `).all(req.user.id);

    res.json({ posts: enrichPosts(posts, req.user.id) });
  } catch (err) {
    console.error('Get bookmarks error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a single post with comments
router.get('/:id', (req, res) => {
  try {
    const post = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.created_at, u.name, u.avatar_url
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    ).get(req.params.id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const likeCount = db.prepare(
      'SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?'
    ).get(post.id).c;

    const likedByMe = null; // set by client if authenticated

    const comments = db.prepare(
      `SELECT c.id, c.user_id, c.content, c.created_at, u.name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.created_at DESC`
    ).all(post.id);

    res.json({ post: { ...post, like_count: likeCount, comments } });
  } catch (err) {
    console.error('Get post error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all posts by a user (for profile page)
router.get('/user/:userId', (req, res) => {
  try {
    const posts = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.created_at,
              (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS like_count
       FROM posts p
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`
    ).all(req.params.userId);

    res.json({ posts });
  } catch (err) {
    console.error('Get user posts error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a post's content (only by the author)
router.patch('/:id', authenticateToken, (req, res) => {
  try {
    const { content } = req.body;
    if (!content || typeof content !== 'string' || content.trim() === '') {
      return res.status(400).json({ error: 'Post content is required' });
    }

    const existing = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (existing.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own posts' });
    }

    db.prepare('UPDATE posts SET content = ? WHERE id = ?').run(content.trim(), req.params.id);

    const updated = db.prepare(
      `SELECT p.id, p.user_id, p.content, p.image_url, p.poll_data, p.created_at,
              u.name, u.avatar_url, u.status_text
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    ).get(req.params.id);

    const [enriched] = enrichPosts([updated], req.user.id);
    res.json({ post: enriched });
  } catch (err) {
    console.error('Update post error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a post (only by the author)
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const post = db.prepare('SELECT user_id, image_url FROM posts WHERE id = ?').get(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    if (post.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    // Remove image file if exists
    if (post.image_url) {
      const filePath = path.join(__dirname, '..', post.image_url);
      fs.unlink(filePath, err => {
        if (err) console.error('Failed to delete image file:', err.message);
      });
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
    res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error('Delete post error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
