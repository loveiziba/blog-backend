const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { full_name, username, password } = req.body;
  if (!full_name || !username || !password)
    return res.status(400).json({ message: 'Tous les champs sont requis' });

  const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (exists) return res.status(400).json({ message: "Nom d'utilisateur déjà pris" });

  const hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO users (full_name, username, password) VALUES (?, ?, ?)')
    .run(full_name, username, hash);

  res.status(201).json({ message: 'Inscription réussie' });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

  if (!user || !bcrypt.compareSync(password || '', user.password))
    return res.status(401).json({ message: 'Identifiants incorrects' });

  const token = jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: { id: user.id, full_name: user.full_name, username: user.username },
  });
});

// GET /api/auth/me : infos de l'utilisateur connecté
router.get('/me', auth, (req, res) => {
  const user = db
    .prepare('SELECT id, full_name, username FROM users WHERE id = ?')
    .get(req.user.id);
  if (!user) return res.status(404).json({ message: 'Utilisateur introuvable' });
  res.json(user);
});

module.exports = router;
