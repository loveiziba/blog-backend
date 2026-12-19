const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const canView = require('../utils/canView');

const router = express.Router();
router.use(auth);

const SELECT = `
  SELECT a.id, a.user_id, a.title, a.content, a.is_public, a.created_at,
         u.full_name AS author_name, u.username AS author_username
  FROM articles a
  JOIN users u ON u.id = a.user_id
`;

// GET /api/articles/dashboard : mes articles + articles publics de mes amis
router.get('/dashboard', (req, res) => {
  const articles = db.prepare(`
    ${SELECT}
    WHERE a.user_id = ?
       OR (a.is_public = 1 AND a.user_id IN
            (SELECT friend_id FROM friends WHERE user_id = ?))
    ORDER BY a.created_at DESC, a.id DESC
  `).all(req.user.id, req.user.id);
  res.json(articles);
});

// GET /api/articles/mine : seulement mes articles
router.get('/mine', (req, res) => {
  const articles = db
    .prepare(`${SELECT} WHERE a.user_id = ? ORDER BY a.created_at DESC, a.id DESC`)
    .all(req.user.id);
  res.json(articles);
});

// GET /api/articles/:id : un article (si j'ai le droit de le voir)
router.get('/:id', (req, res) => {
  const article = db.prepare(`${SELECT} WHERE a.id = ?`).get(req.params.id);
  if (!article || !canView(article, req.user.id))
    return res.status(404).json({ message: 'Article introuvable' });
  res.json(article);
});

// POST /api/articles : créer un article
router.post('/', (req, res) => {
  const { title, content, is_public } = req.body;
  if (!title || !content)
    return res.status(400).json({ message: 'Titre et contenu requis' });

  const result = db
    .prepare('INSERT INTO articles (user_id, title, content, is_public) VALUES (?, ?, ?, ?)')
    .run(req.user.id, title, content, is_public ? 1 : 0);

  const article = db.prepare(`${SELECT} WHERE a.id = ?`).get(result.lastInsertRowid);
  res.status(201).json(article);
});

// PUT /api/articles/:id : modifier (auteur seulement)
router.put('/:id', (req, res) => {
  const article = db.prepare('SELECT * FROM articles WHERE id = ?').get(req.params.id);
  if (!article) return res.status(404).json({ message: 'Article introuvable' });
  if (article.user_id !== req.user.id)
    return res.status(403).json({ message: 'Action interdite' });

  const { title, content, is_public } = req.body;
  if (!title || !content)
    return res.status(400).json({ message: 'Titre et contenu requis' });

  db.prepare('UPDATE articles SET title = ?, content = ?, is_public = ? WHERE id = ?')
    .run(title, content, is_public ? 1 : 0, article.id);

  res.json(db.prepare(`${SELECT} WHERE a.id = ?`).get(article.id));
});

// DELETE /api/articles/:id : supprimer (auteur seulement)
router.delete('/:id', (req, res) => {
  const article = db.prepare('SELECT * FROM articles WHERE id = ?').get(req.params.id);
  if (!article) return res.status(404).json({ message: 'Article introuvable' });
  if (article.user_id !== req.user.id)
    return res.status(403).json({ message: 'Action interdite' });

  db.prepare('DELETE FROM articles WHERE id = ?').run(article.id);
  res.json({ message: 'Article supprimé' });
});

module.exports = router;
