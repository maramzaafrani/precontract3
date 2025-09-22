# app/main.py
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn

from .database import connect_to_mongo, close_mongo_connection
from .crud import (
    get_schools_router,
    get_students_router,
    get_contracts_router,
    get_precontracts_router,
)
from .routes.emails import router as email_router


app = FastAPI(
    title="Contrat d'Apprentissage API",
    description="API pour gérer les contrats d'apprentissage",
    version="1.0.0",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # à restreindre en prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup / Shutdown
@app.on_event("startup")
async def startup_db_client():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_db_client():
    await close_mongo_connection()

# Route racine
@app.get("/")
async def root():
    return {"message": "Bienvenue sur l'API de gestion des contrats d'apprentissage"}

# Montée des routers
app.include_router(get_schools_router(),      prefix="/api/schools",      tags=["Écoles"])
app.include_router(get_students_router(),     prefix="/api/students",     tags=["Étudiants"])
app.include_router(get_contracts_router(),    prefix="/api/contracts",    tags=["Contrats"])
app.include_router(get_precontracts_router(), prefix="/api/precontracts", tags=["Pré-Contrats"])
app.include_router(email_router,              prefix="/api/emails",       tags=["Emails"])   # ← ROUTER EMAILS

# Gestion globale des erreurs
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"message": f"Une erreur s'est produite: {str(exc)}"},
    )

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
