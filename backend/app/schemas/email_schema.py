# app/schemas/email_schema.py
from pydantic import BaseModel, EmailStr

class LinkEmailRequest(BaseModel):
    contract_id: str      # l'ID du pré-contrat
    email:       EmailStr # adresse e-mail du destinataire
