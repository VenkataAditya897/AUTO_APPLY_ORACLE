from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.db import get_db
from app.models.profile import Profile
from app.schemas.profile import ProfileCreate
from app.core.deps import get_current_user
from app.models.skill import Skill
from app.models.experience import Experience
from app.models.project import Project
from app.models.education import Education
from app.models.certification import Certification
from fastapi import UploadFile, File
import shutil
from app.models.job import Job
import os
from supabase import create_client, Client

os.makedirs("uploads", exist_ok=True)
router = APIRouter()

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")

@router.post("/")
def create_or_update_profile(
    profile: ProfileCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    existing = db.query(Profile).filter(Profile.user_id == user_id).first()
    
    profile_data = profile.dict(exclude={"skills", "experience", "education", "projects", "certifications"})

    if existing:
        # UPDATE
        for key, value in profile_data.items():
            setattr(existing, key, value)
    else:
        # CREATE
        db_profile = Profile(**profile_data, user_id=user_id)
        db.add(db_profile)
        
    # Update skills
    db.query(Skill).filter(Skill.user_id == user_id).delete()
    for skill_name in profile.skills:
        db.add(Skill(user_id=user_id, name=skill_name))

    # Update experience
    db.query(Experience).filter(Experience.user_id == user_id).delete()
    for exp in profile.experience:
        db.add(Experience(**exp.dict(), user_id=user_id))

    # Update education
    db.query(Education).filter(Education.user_id == user_id).delete()
    for edu in profile.education:
        db.add(Education(**edu.dict(), user_id=user_id))

    # Update projects
    db.query(Project).filter(Project.user_id == user_id).delete()
    for proj in profile.projects:
        db.add(Project(**proj.dict(), user_id=user_id))

    # Update certifications
    db.query(Certification).filter(Certification.user_id == user_id).delete()
    for cert in profile.certifications:
        db.add(Certification(**cert.dict(), user_id=user_id))

    db.commit()
    return {"message": "Profile updated"}
@router.get("/")
def get_profile(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    skills = db.query(Skill).filter(Skill.user_id == user_id).all()
    exp = db.query(Experience).filter(Experience.user_id == user_id).all()
    projects = db.query(Project).filter(Project.user_id == user_id).all()
    education = db.query(Education).filter(Education.user_id == user_id).all()
    certifications = db.query(Certification).filter(Certification.user_id == user_id).all()

    return {
        "profile": profile,
        "skills": skills,
        "experience": exp,
        "projects": projects,
        "education": education,
        "certifications": certifications
    }
@router.post("/upload-resume")
def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    if not SUPABASE_URL or not SUPABASE_KEY:
        return {"error": "Supabase credentials not found"}
        
    try:
        supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        
        file_bytes = file.file.read()
        unique_filename = f"{user_id}_{file.filename}"
        
        # Upload to Supabase 'resumes' bucket
        supabase.storage.from_("resumes").upload(
            unique_filename,
            file_bytes,
            {"content-type": file.content_type, "upsert": "true"}
        )
        
        public_url = supabase.storage.from_("resumes").get_public_url(unique_filename)
        
        profile = db.query(Profile).filter(Profile.user_id == user_id).first()
        if profile:
            profile.resume_url = public_url
            db.commit()
            
        return {"url": public_url}
        
    except Exception as e:
        print(f"Error uploading resume to Supabase: {e}")
        return {"error": str(e)}

@router.delete("/resume")
def delete_resume(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if profile and profile.resume_url:
        try:
            if SUPABASE_URL and SUPABASE_KEY and "supabase.co" in profile.resume_url:
                supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
                filename = profile.resume_url.split("/")[-1]
                supabase.storage.from_("resumes").remove([filename])
        except Exception as e:
            print(f"Error deleting resume from Supabase: {e}")
            
        profile.resume_url = None
        db.commit()
    return {"message": "Resume deleted"}


@router.get("/dashboard")
def dashboard_data(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    skills = db.query(Skill).filter(Skill.user_id == user_id).all()
    exp = db.query(Experience).filter(Experience.user_id == user_id).all()
    projects = db.query(Project).filter(Project.user_id == user_id).all()

    jobs = db.query(Job).filter(Job.user_id == user_id).order_by(Job.created_at.desc()).limit(5).all()

    # ✅ PROFILE COMPLETENESS LOGIC
    fields = [
        profile.first_name if profile else None,
        profile.last_name if profile else None,
        profile.phone if profile else None,
        profile.location if profile else None,
        profile.resume_url if profile else None,
    ]

    filled = sum(1 for f in fields if f)
    completeness = int((filled / len(fields)) * 100)

    return {
        "total_experience": profile.total_experience if profile else "0",
        "skills_count": len(skills),
        "profile_completeness": completeness,
        "recent_jobs": jobs
    }