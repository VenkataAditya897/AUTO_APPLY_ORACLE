from app.core.db import SessionLocal
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import Skill
from app.models.experience import Experience
from app.models.project import Project
from app.models.education import Education
from app.models.certification import Certification

db = SessionLocal()

EMAIL = "venkataaditya897@gmail.com"

try:
    # ============================================================
    # FIND EXISTING USER
    # ============================================================
    user = db.query(User).filter(User.email == EMAIL).first()

    if not user:
        raise Exception(f"❌ User with email {EMAIL} not found")

    print(f"✅ Found existing user: {user.email}")
    print(f"✅ User ID: {user.id}")
    print("🔒 Password will NOT be changed")
    print("🔒 User record will NOT be deleted")

    # ============================================================
    # DELETE EXISTING RESUME DATA
    # ============================================================

    print("\n🗑️ Deleting existing resume data...")

    # Certifications
    deleted = (
        db.query(Certification)
        .filter(Certification.user_id == user.id)
        .delete(synchronize_session=False)
    )
    print(f"   Certifications deleted: {deleted}")

    # Projects
    deleted = (
        db.query(Project)
        .filter(Project.user_id == user.id)
        .delete(synchronize_session=False)
    )
    print(f"   Projects deleted: {deleted}")

    # Experiences
    deleted = (
        db.query(Experience)
        .filter(Experience.user_id == user.id)
        .delete(synchronize_session=False)
    )
    print(f"   Experiences deleted: {deleted}")

    # Education
    deleted = (
        db.query(Education)
        .filter(Education.user_id == user.id)
        .delete(synchronize_session=False)
    )
    print(f"   Education records deleted: {deleted}")

    # Skills
    deleted = (
        db.query(Skill)
        .filter(Skill.user_id == user.id)
        .delete(synchronize_session=False)
    )
    print(f"   Skills deleted: {deleted}")

    

    db.commit()

    print("\n" + "=" * 60)
    print("✅ ALL RESUME DATA DELETED")
    print("=" * 60)
    print(f"👤 User: {user.email}")
    print(f"🆔 User ID: {user.id}")
    print("🔐 Password: UNCHANGED")
    print("📧 Email: UNCHANGED")
    print("✅ You can now insert fresh resume data.")
    print("=" * 60)

except Exception as e:
    db.rollback()
    print(f"\n❌ ERROR: {e}")
    print("🔄 Changes rolled back. Nothing was deleted.")

finally:
    db.close()