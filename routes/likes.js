const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// Like / React to a post
router.post('/', authenticateToken, (req, res) => {
  try {
    const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(req.params.postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const reaction = req.body && req.body.reaction ? req.body.reaction : 'star';
    const existing = db.prepare(
      'SELECT id, reaction_type FROM post_likes WHERE user_id = ? AND post_id = ?'
    ).get(req.user.id, req.params.postId);

    let action = 'added';
    if (existing) {
      if (existing.reaction_type === reaction) {
        // Toggle off
        db.prepare('DELETE FROM post_likes WHERE id = ?').run(existing.id);
        action = 'removed';
      } else {
        // Switch reaction
        db.prepare('UPDATE post_likes SET reaction_type = ? WHERE id = ?').run(reaction, existing.id);
        action = 'updated';
      }
    } else {
      db.prepare(
        'INSERT INTO post_likes (user_id, post_id, reaction_type) VALUES (?, ?, ?)'
      ).run(req.user.id, req.params.postId, reaction);

      // Notify post author (if not the liker)
      if (post.user_id !== req.user.id) {
        db.prepare(
          "INSERT INTO notifications (user_id, actor_id, type, post_id, created_at) VALUES (?, ?, ?, ?, datetime('now'))"
        ).run(post.user_id, req.user.id, 'like', req.params.postId);
      }
    }

    const likeCount = db.prepare(
      'SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?'
    ).get(req.params.postId).c;

    const summary = db.prepare(
      'SELECT reaction_type, COUNT(*) AS count FROM post_likes WHERE post_id = ? GROUP BY reaction_type'
    ).all(req.params.postId);

    const myRec = db.prepare(
      'SELECT reaction_type FROM post_likes WHERE user_id = ? AND post_id = ?'
    ).get(req.user.id, req.params.postId);

    res.json({
      message: `Reaction ${action}`,
      like_count: likeCount,
      liked_by_me: !!myRec,
      my_reaction: myRec ? myRec.reaction_type : null,
      reactions: summary,
    });
  } catch (err) {
    console.error('Like error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Unlike a post
router.delete('/', authenticateToken, (req, res) => {
  try {
    const result = db.prepare(
      'DELETE FROM post_likes WHERE user_id = ? AND post_id = ?'
    ).run(req.user.id, req.params.postId);

    if (result.changes === 0) {
      return res.status(400).json({ error: 'You have not liked this post' });
    }

    const likeCount = db.prepare(
      'SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?'
    ).get(req.params.postId).c;

    res.json({ message: 'Post unliked', like_count: likeCount });
  } catch (err) {
    console.error('Unlike error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get like status and count for a post
router.get('/status', authenticateToken, (req, res) => {
  try {
    const likeCount = db.prepare(
      'SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?'
    ).get(req.params.postId).c;

    const myRec = db.prepare(
      'SELECT reaction_type FROM post_likes WHERE user_id = ? AND post_id = ?'
    ).get(req.user.id, req.params.postId);

    const summary = db.prepare(
      'SELECT reaction_type, COUNT(*) AS count FROM post_likes WHERE post_id = ? GROUP BY reaction_type'
    ).all(req.params.postId);

    res.json({
      like_count: likeCount,
      liked_by_me: !!myRec,
      my_reaction: myRec ? myRec.reaction_type : null,
      reactions: summary,
    });
  } catch (err) {
    console.error('Like status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
