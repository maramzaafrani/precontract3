# Backend de l'Application de Gestion des Contrats

Ce backend fournit une API RESTful pour gérer les contrats d'apprentissage, les écoles et les étudiants.

## Technologies utilisées

- **FastAPI**: Framework web moderne, rapide et hautement performant
- **MongoDB**: Base de données NoSQL pour le stockage des données
- **Motor**: Client MongoDB asynchrone pour Python

## Structure du projet

\`\`\`
backend/
├── app/
│   ├── __init__.py
│   ├── main.py        # Point d'entrée de l'application
│   ├── models.py      # Modèles de données Pydantic
│   ├── crud.py        # Opérations CRUD pour les entités
│   └── database.py    # Configuration de la connexion à MongoDB
├── requirements.txt   # Dépendances Python
└── README.md          # Documentation
\`\`\`

## Installation et démarrage

1. **Prérequis**
   - Python 3.8+
   - MongoDB 4.0+ en cours d'exécution sur localhost:27017

2. **Installation des dépendances**
   \`\`\`bash
   pip install -r requirements.txt
   \`\`\`

3. **Démarrage du serveur**
   \`\`\`bash
   uvicorn app.main:app --reload
   \`\`\`
   Le serveur sera accessible à l'adresse `http://localhost:8000`

4. **Documentation API**
   - Swagger UI: `http://localhost:8000/docs`
   - ReDoc: `http://localhost:8000/redoc`

## Modèles de données

- **École**: Représente un établissement d'enseignement
- **Étudiant**: Représente un apprenti associé à une école
- **Contrat**: Document liant un étudiant et une entreprise

## API Endpoints

### Écoles
- `GET /api/schools` - Liste des écoles
- `POST /api/schools` - Créer une école
- `GET /api/schools/{id}` - Détails d'une école
- `PUT /api/schools/{id}` - Mettre à jour une école
- `DELETE /api/schools/{id}` - Supprimer une école

### Étudiants
- `GET /api/students` - Liste des étudiants
- `POST /api/students` - Créer un étudiant
- `GET /api/students/{id}` - Détails d'un étudiant
- `PUT /api/students/{id}` - Mettre à jour un étudiant
- `DELETE /api/students/{id}` - Supprimer un étudiant

### Contrats
- `GET /api/contracts` - Liste des contrats
- `POST /api/contracts` - Créer un contrat
- `GET /api/contracts/{id}` - Détails d'un contrat
- `PUT /api/contracts/{id}` - Mettre à jour un contrat
- `PUT /api/contracts/{id}/preview` - Mettre à jour l'aperçu d'un contrat
- `DELETE /api/contracts/{id}` - Supprimer un contrat

## Filtrage et pagination

Tous les endpoints de liste prennent en charge:
- Pagination avec `skip` et `limit`
- Recherche avec le paramètre `search`
- Filtrage spécifique par critères

## Gestion des erreurs

Le serveur retourne des codes d'état HTTP appropriés:
- 200: Succès
- 400: Erreur de requête (validation, duplicata)
- 404: Ressource non trouvée
- 500: Erreur serveur
\`\`\`

```gitignore file="backend/.gitignore"
# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
env/
build/
develop-eggs/
dist/
downloads/
eggs/
.eggs/
lib/
lib64/
parts/
sdist/
var/
*.egg-info/
.installed.cfg
*.egg

# Virtual Environment
venv/
ENV/
.env

# IDE
.idea/
.vscode/
*.swp
*.swo

# Logs
logs/
*.log
npm-debug.log*

# OS specific
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db
