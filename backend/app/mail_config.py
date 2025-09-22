from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from pydantic import EmailStr
from dotenv import load_dotenv
import os

load_dotenv()

conf = ConnectionConfig(
    MAIL_USERNAME="zaafranimaram07@gmail.com",
    MAIL_PASSWORD="gbru fsql kjiv ywxq",
    MAIL_FROM="zaafranimaram07@gmail.com",
    MAIL_PORT=587,
    MAIL_SERVER="smtp.gmail.com",
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True
)

async def send_email(to: EmailStr, link: str):
    html = f"""
    <h2>Complétez votre fiche</h2>
    <p>Bonjour,</p>
    <p>Merci de cliquer sur ce lien pour remplir la fiche :</p>
    <a href="{link}">{link}</a>
    <p>Cordialement,<br>Votre équipe</p>
    """
    message = MessageSchema(
        subject="Lien pour votre pré-contrat",
        recipients=[to],
        body=html,
        subtype="html"
    )
    fm = FastMail(conf)
    await fm.send_message(message)
