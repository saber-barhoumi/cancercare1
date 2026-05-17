# CancerCare

Plateforme full-stack basée sur le cahier des charges fourni : frontend Angular 17, backend Node.js/Express, MongoDB, JWT, RBAC, notifications, messagerie, ressources éducatives et chatbot Groq.

## Structure

- `backend/` : API REST Express + MongoDB.
- `frontend/` : Application Angular moderne (v17+) utilisant une architecture modulaire basée sur les fonctionnalités (features/modules).
- `MIGRATION_GUIDE.md` : Détails complets sur la nouvelle architecture et la standardisation des composants.
- `docker-compose.yml` : MongoDB + Redis pour le développement local.
- `docs/GUIDE_COMPLET.md` : Guide complet d’installation et de configuration.

## Démarrage rapide

```bash
docker compose up -d
npm install
npm run install:all
npm run seed:admin
npm run dev
```

URLs locales :

- Frontend : `http://localhost:4200`
- Backend : `http://localhost:5000/api`
- Swagger : `http://localhost:5000/api/docs`

Après les dernières fonctionnalités OCR, relance aussi :

```bash
npm install --prefix backend
```

Compte admin de développement :

- Email : `admin@cancercare.local`
- Mot de passe : `Admin@123456`

Remplace ces valeurs avant tout déploiement réel.
