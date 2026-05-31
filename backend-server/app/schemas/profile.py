from pydantic import BaseModel
from typing import Optional

class ExperienceCreate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None

class EducationCreate(BaseModel):
    college: Optional[str] = None
    degree: Optional[str] = None
    gpa: Optional[str] = None
    start_year: Optional[str] = None
    end_year: Optional[str] = None

class ProjectCreate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    tech: Optional[str] = None

class CertificationCreate(BaseModel):
    name: Optional[str] = None
    year: Optional[str] = None

class ProfileCreate(BaseModel):
    first_name: str
    last_name: str
    phone: str
    location: str
    linkedin: Optional[str] = None
    github: Optional[str] = None
    total_experience: Optional[str] = None
    skills: Optional[list[str]] = []
    experience: Optional[list[ExperienceCreate]] = []
    education: Optional[list[EducationCreate]] = []
    projects: Optional[list[ProjectCreate]] = []
    certifications: Optional[list[CertificationCreate]] = []