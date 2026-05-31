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
os.makedirs("uploads", exist_ok=True)
router = APIRouter()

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
    file_path = f"uploads/{user_id}_{file.filename}"

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    profile = db.query(Profile).filter(Profile.user_id == user_id).first()

    if profile:
        profile.resume_url = file_path
        db.commit()

    return {"url": file_path}

@router.delete("/resume")
def delete_resume(
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    if profile:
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