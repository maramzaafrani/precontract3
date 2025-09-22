from fastapi import APIRouter, HTTPException
from ..schemas.email_schema import LinkEmailRequest
from ..mail_config import send_email
import os

router = APIRouter()
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

@router.post("/send-precontract-link")
async def send_precontract_link(req: LinkEmailRequest):
    # Construire le lien public
    link = f"{FRONTEND_URL}/{req.contract_id}"
    try:
        await send_email(req.email, link)
        return {"message": "Email envoyé !"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
        