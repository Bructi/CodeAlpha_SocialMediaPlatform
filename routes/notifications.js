const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// Get notifications for the authenticated user
router.get('/', authenticateToken, (req, res) => {
  try {
    const notifications = db.prepare(
      `SELECT n.id, n.user_id, n.actor_id, n.type, n.post_id, n.comment_id,
              n.read, n.created_at,
              a.name AS actor_name, a.avatar_url AS actor_avatar
       FROM notifications n
       JOIN users a ON a.id = n.actor_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`
    ).all(req.user.id);

    res.json({ notifications });
  } catch (err) {
    console.error('Get notifications error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark a notification as read
router.patch('/:id/read', authenticateToken, (req, res) => {
  try {
    const result = db.prepare(
      'UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?'
    ).run(req.params.id, req.user.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ message: 'Marked as read' });
  } catch (err) {
    console.error('Mark read error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get unread notification count
router.get('/unread-count', authenticateToken, (req, res) => {
  try {
    const count = db.prepare(
      'SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND read = 0'
    ).get(req.user.id).c;

    res.json({ unread_count: count });
  } catch (err) {
    console.error('Unread count error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
