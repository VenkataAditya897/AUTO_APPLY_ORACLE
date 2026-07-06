from fastapi import FastAPI
from app.routes import auth, profile
from app.models import user_channel
# 👇 IMPORTANT
from app.routes import manual
from fastapi.middleware.cors import CORSMiddleware
# import all models so SQLAlchemy sees them
from app.models import user, profile as profile_model
from app.routes import profile_details
from app.models import telegram_message
from app.models import skill, experience, project, education
from app.models import classified_message
from app.models import certification
from app.models import job
from app.models import payment
from app.routes import telegram
from app.routes import analytics
from app.models import google_account
from app.routes import google_auth
from fastapi.staticfiles import StaticFiles
from app.routes import linkedin
from app.routes import process
from app.routes import autofill
from app.routes import google_form_autofill
from app.routes import ws
from app.routes import devices
from app.routes import admin, admin_logs, admin_broadcast
from app.models import feedback as feedback_model
from app.routes import feedback
from app.routes import settings
from app.routes import applications

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
# 👇 CREATE ALL TABLES HERE

from app.routes import webhooks

app.include_router(auth.router, prefix="/auth")
app.include_router(profile.router, prefix="/profile")
app.include_router(profile_details.router, prefix="/profile")
app.include_router(telegram.router, prefix="/telegram")
app.include_router(analytics.router, prefix="/analytics")
app.include_router(google_auth.router, prefix="/auth")
app.include_router(linkedin.router, prefix="/linkedin", tags=["LinkedIn"])
app.include_router(manual.router, prefix="/manual")
app.include_router(process.router, prefix="/jobs")
app.include_router(autofill.router, prefix="/autofill")
app.include_router(
    google_form_autofill.router,
    prefix="/google-form-autofill"
)
app.include_router(ws.router, prefix="/ws")
app.include_router(admin.router, prefix="/admin")
app.include_router(admin_logs.router, prefix="/admin/logs")
app.include_router(admin_broadcast.router, prefix="/admin/broadcast")
app.include_router(feedback.router, prefix="/feedback")
app.include_router(settings.router, prefix="/settings")
app.include_router(webhooks.router, prefix="/webhooks")
app.include_router(applications.router, prefix="/applications")
app.include_router(devices.router, prefix="/devices")

@app.get("/health")
def health_check():
    return {"status": "ok"}