# Blog Personnel - Backend (Node.js / Express / SQLite)

## Installation (Node.js 22.5 ou plus requis)
```bash
npm install
npm run dev     # développement (nodemon)
npm start       # production
```
Le fichier `.env` contient `PORT`, `JWT_SECRET` et `DB_PATH`. La base `blog.db` est créée automatiquement.

## Routes (token JWT requis sauf register/login : `Authorization: Bearer <token>`)

| Méthode | Route | Description |
|---|---|---|
| POST | /api/auth/register | `{full_name, username, password}` |
| POST | /api/auth/login | `{username, password}` → `{token, user}` |
| GET | /api/auth/me | utilisateur connecté |
| GET | /api/articles/dashboard | mes articles + articles publics de mes amis |
| GET | /api/articles/mine | mes articles |
| GET | /api/articles/:id | un article visible |
| POST | /api/articles | `{title, content, is_public}` |
| PUT | /api/articles/:id | modifier (auteur) |
| DELETE | /api/articles/:id | supprimer (auteur) |
| GET | /api/friends | ma liste d'amis |
| GET | /api/friends/search?username=abc | rechercher des utilisateurs |
| POST | /api/friends | `{friend_id}` ajouter un ami |
| DELETE | /api/friends/:id | retirer un ami |
| GET | /api/articles/:id/comments | commentaires d'un article |
| POST | /api/articles/:id/comments | `{content}` |
| DELETE | /api/comments/:id | supprimer son commentaire |
