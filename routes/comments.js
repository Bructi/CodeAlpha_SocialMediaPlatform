const express = require('express');
const router = express.Router({ mergeParams: true });
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// Get comments for a post
router.get('/', (req, res) => {
  try {
    const comments = db.prepare(
      `SELECT c.id, c.user_id, c.content, c.created_at, u.name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.post_id = ?
       ORDER BY c.created_at DESC`
    ).all(req.params.postId);

    res.json({ comments });
  } catch (err) {
    console.error('Get comments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add a comment to a post
router.post('/', authenticateToken, (req, res) => {
  try {
    const { content } = req.body;
    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(req.params.postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const result = db.prepare(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
    ).run(req.params.postId, req.user.id, content.trim());

    // Notify post author (if not the commenter)
    if (post.user_id !== req.user.id) {
      db.prepare(
        'INSERT INTO notifications (user_id, actor_id, type, post_id, comment_id, created_at) VALUES (?, ?, ?, ?, ?, datetime(\'now\'))'
      ).run(post.user_id, req.user.id, 'comment', req.params.postId, result.lastInsertRowid);
    }

    const comment = db.prepare(
      `SELECT c.id, c.user_id, c.content, c.created_at, u.name, u.avatar_url
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.id = ?`
    ).get(result.lastInsertRowid);

    res.status(201).json({ comment });
  } catch (err) {
    console.error('Create comment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a comment (only by the author)
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const comment = db.prepare('SELECT user_id, post_id FROM comments WHERE id = ?').get(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
