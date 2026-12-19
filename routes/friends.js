const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /api/friends : ma liste d'amis
router.get('/', (req, res) => {
  const friends = db.prepare(`
    SELECT u.id, u.full_name, u.username
    FROM friends f
    JOIN users u ON u.id = f.friend_id
    WHERE f.user_id = ?
    ORDER BY u.full_name
  `).all(req.user.id);
  res.json(friends);
});

// GET /api/friends/search?username=abc : chercher des utilisateurs
router.get('/search', (req, res) => {
  const q = (req.query.username || '').trim();
  if (!q) return res.json([]);

  const users = db.prepare(`
    SELECT u.id, u.full_name, u.username,
           EXISTS (SELECT 1 FROM friends f
                   WHERE f.user_id = ? AND f.friend_id = u.id) AS is_friend
    FROM users u
    WHERE u.username LIKE ? AND u.id != ?
    LIMIT 20
  `).all(req.user.id, `%${q}%`, req.user.id);

  res.json(users.map((u) => ({ ...u, is_friend: !!u.is_friend })));
});

// POST /api/friends { friend_id } : ajouter un ami (amitié dans les deux sens)
router.post('/', (req, res) => {
  const friendId = Number(req.body.friend_id);
  if (!friendId || friendId === req.user.id)
    return res.status(400).json({ message: 'Ami invalide' });

  const friend = db.prepare('SELECT id, full_name, username FROM users WHERE id = ?').get(friendId);
  if (!friend) return res.status(404).json({ message: 'Utilisateur introuvable' });

  const insert = db.prepare('INSERT OR IGNORE INTO friends (user_id, friend_id) VALUES (?, ?)');
  db.transaction(() => {
    insert.run(req.user.id, friendId);
    insert.run(friendId, req.user.id);
  })();

  res.status(201).json(friend);
});

// DELETE /api/friends/:id : retirer un ami
router.delete('/:id', (req, res) => {
  const friendId = Number(req.params.id);
  const del = db.prepare('DELETE FROM friends WHERE user_id = ? AND friend_id = ?');
  db.transaction(() => {
    del.run(req.user.id, friendId);
    del.run(friendId, req.user.id);
  })();
  res.json({ message: 'Ami retiré' });
});

module.exports = router;
