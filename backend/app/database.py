from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ServerSelectionTimeoutError
import logging

# Configuration de la base de données
MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "contract_management"

# Initialisation du client MongoDB
client = None
db = None

async def connect_to_mongo():
    """
    Établit une connexion à la base de données MongoDB.
    """
    global client, db
    try:
        logging.info(f"Connexion à MongoDB sur {MONGO_URL}...")
        client = AsyncIOMotorClient(MONGO_URL, serverSelectionTimeoutMS=5000)
        # Vérifier que la connexion est établie
        await client.admin.command('ping')
        db = client[DB_NAME]
        logging.info("Connecté à MongoDB avec succès.")
        
        # Créer des index pour améliorer les performances
        await db.schools.create_index("code", unique=True)
        await db.students.create_index("email", unique=True)
        await db.contracts.create_index("student_id")
        await db.contracts.create_index("status")
        
        logging.info("Index créés avec succès.")
    except ServerSelectionTimeoutError:
        logging.error("Impossible de se connecter à MongoDB. Vérifiez que le serveur est en cours d'exécution.")
        raise

async def close_mongo_connection():
    """
    Ferme la connexion à la base de données MongoDB.
    """
    global client
    if client:
        logging.info("Fermeture de la connexion MongoDB...")
        client.close()
        logging.info("Connexion MongoDB fermée avec succès.")

def get_database():
    """
    Récupère l'instance de la base de données.
    """
    return db
