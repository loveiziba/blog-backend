const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const canView = require('../utils/canView');

const router = express.Router();
router.use(auth);

// Récupère l'article et vérifie que l'utilisateur peut le voir
function getVisibleArticle(articleId, userId) {
  const article = db.prepare('SELECT * FROM articles WHERE id = ?').get(articleId);
  if (!article || !canView(article, userId)) return null;
  return article;
}

// GET /api/articles/:articleId/comments
router.get('/articles/:articleId/comments', (req, res) => {
  if (!getVisibleArticle(req.params.articleId, req.user.id))
    return res.status(404).json({ message: 'Article introuvable' });

  const comments = db.prepare(`
    SELECT c.id, c.article_id, c.user_id, c.content, c.created_at,
           u.full_name AS author_name, u.username AS author_username
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.article_id = ?
    ORDER BY c.created_at ASC, c.id ASC
  `).all(req.params.articleId);
  res.json(comments);
});

// POST /api/articles/:articleId/comments { content }
router.post('/articles/:articleId/comments', (req, res) => {
  if (!getVisibleArticle(req.params.articleId, req.user.id))
    return res.status(404).json({ message: 'Article introuvable' });

  const content = (req.body.content || '').trim();
  if (!content) return res.status(400).json({ message: 'Commentaire vide' });

  const result = db
    .prepare('INSERT INTO comments (article_id, user_id, content) VALUES (?, ?, ?)')
    .run(req.params.articleId, req.user.id, content);

  const comment = db.prepare(`
    SELECT c.id, c.article_id, c.user_id, c.content, c.created_at,
           u.full_name AS author_name, u.username AS author_username
    FROM comments c JOIN users u ON u.id = c.user_id
    WHERE c.id = ?
  `).get(result.lastInsertRowid);
  res.status(201).json(comment);
});

// DELETE /api/comments/:id : supprimer son propre commentaire
router.delete('/comments/:id', (req, res) => {
  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(req.params.id);
  if (!comment) return res.status(404).json({ message: 'Commentaire introuvable' });
  if (comment.user_id !== req.user.id)
    return res.status(403).json({ message: 'Action interdite' });

  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  res.json({ message: 'Commentaire supprimé' });
});

module.exports = router;
