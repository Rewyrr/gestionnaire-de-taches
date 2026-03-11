# 📋 TaskManager — Django + JavaScript

Gestionnaire de tâches Kanban avec drag & drop, authentification JWT et API REST. Le readme et les icônes ont été généré par IA

## Stack technique
- **Backend** : Django 4.2, Django REST Framework, SimpleJWT
- **Frontend** : JavaScript vanilla (Fetch API, Drag & Drop natif)
- **Base de données** : SQLite (dev) → PostgreSQL (prod)

## Structure du projet

```
gestionnaire-de-taches/
└── task_manager/
    ├── manage.py
    ├── db.sqlite3
    ├── static/
    │   └── js/
    │       ├── api.js        # Client HTTP + gestion JWT
    │       └── kanban.js     # Drag & drop + modal création/édition
    ├── templates/
    │   └── index.html        # Interface Kanban complète
    ├── task_manager/         # Config Django
    │   ├── settings.py
    │   └── urls.py
    ├── tasks/                # App Django
    │   ├── models.py         # Modèles Task et Tag
    │   ├── admin.py
    │   ├── apps.py
    │   └── signals.py        # Alertes deadline
    └── api/                  # API REST
        ├── views.py          # ViewSets DRF
        ├── serializers.py
        └── urls.py
```

## Installation

```bash
# 1. Cloner / télécharger le projet

# 2. Créer l'environnement virtuel
python -m venv venv
source venv/bin/activate   # Windows : venv\Scripts\activate

# 3. Installer les dépendances
pip install -r requirements.txt

# 4. Créer les migrations
python manage.py makemigrations tasks
python manage.py migrate

# 5. Créer un compte admin
python manage.py createsuperuser

# 6. Lancer le serveur
python manage.py runserver
```

Accéder à : http://localhost:8000

## Endpoints API

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/token/` | Login → JWT tokens |
| POST | `/api/token/refresh/` | Refresh token |
| GET | `/api/tasks/` | Liste des tâches (filtrable) |
| POST | `/api/tasks/` | Créer une tâche |
| PATCH | `/api/tasks/{id}/` | Mettre à jour une tâche |
| DELETE | `/api/tasks/{id}/` | Supprimer une tâche |
| PATCH | `/api/tasks/reorder/` | Mettre à jour l'ordre (drag & drop) |
| GET | `/api/tasks/stats/` | Statistiques par statut |
| GET | `/api/tags/` | Liste des tags |
| POST | `/api/tags/` | Créer un tag |

## Fonctionnalités

- **Kanban** : 3 colonnes (À faire / En cours / Terminé) avec drag & drop natif
- **Tâches** : titre, description, priorité (haute/moyenne/faible), deadline, tags
- **Filtres** : recherche par texte, filtre par priorité
- **Stats** : compteurs en temps réel dans le header
- **Auth JWT** : login/logout, refresh automatique du token expiré
- **Alertes** : signal Django si deadline dans moins de 24h