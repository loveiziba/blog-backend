const db = require('../db');

// Un article est visible par son auteur,
// ou par un ami de l'auteur si l'article est public.
module.exports = (article, userId) => {
  if (article.user_id === userId) return true;
  if (!article.is_public) return false;
  const friend = db
    .prepare('SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ?')
    .get(userId, article.user_id);
  return !!friend;
};
