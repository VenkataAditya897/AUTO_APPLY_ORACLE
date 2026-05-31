from app.core.db import SessionLocal
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import Skill
from app.models.experience import Experience
from app.models.project import Project
from app.models.education import Education
from app.models.certification import Certification
from app.core.security import hash_password

db = SessionLocal()

try:
    # ---------------- USER ----------------
    user = User(
        email="venkataaditya897@gmail.com",
        password=hash_password("aditya01")  # ✅ UPDATED
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # ---------------- PROFILE ----------------
    profile = Profile(
        user_id=user.id,
        first_name="Venkata",
        last_name="Aditya Gopalapuram",
        phone="8978057144",
        location="Hyderabad",
        linkedin="https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a/",
        github="https://github.com/VenkataAditya897",
        total_experience="0 years 8 months"  # ✅ IMPORTANT
    )
    db.add(profile)

    # ---------------- SKILLS ----------------
    skills = [
        "Python", "Java", "C++", "JavaScript", "SQL", "HTML", "CSS",
        "FastAPI", "Flask", "React", "Node.js", "Express.js", "Laravel",
        "MySQL", "PostgreSQL", "MongoDB",
        "Docker", "Linux", "Git", "GitHub",
        "RAG", "LangChain", "CrewAI", "Prompt Engineering",
        "Vector Databases", "Pandas", "TensorFlow", "OpenCV",
        "REST APIs", "Microservices", "Automation",
        "API Design", "OOP", "DSA"
    ]

    for s in skills:
        db.add(Skill(user_id=user.id, name=s))

    # ---------------- EDUCATION ----------------
    edu = Education(
        user_id=user.id,
        college="Sreenidhi Institute of Science & Technology",
        degree="B.Tech",
        gpa="8.10 / 10.0",
        start_year="2021",
        end_year="2025"
    )
    db.add(edu)

    # ---------------- EXPERIENCE 1 ----------------
    exp1 = Experience(
        user_id=user.id,
        company="Tekisho Infotech Pvt Ltd",
        role="AI Innovation Associate Intern",
        start_date="2026-03",
        end_date="Present",
        description="""
Engineered multi-agent AI workflows using LangChain, enabling autonomous task decomposition and parallel agent 
execution for enterprise use cases.  
Built and integrated end-to-end AI applications with backend APIs, connecting RAG pipelines and vector database 
retrieval to production services. 
Recognised as Best Performer Intern and awarded a cash performance bonus within 2 months of joining out of the full 
intern cohort. 
Optimised prompt engineering strategies across multiple LLM models, improving output consistency and reducing 
iteration cycles significantly. 
"""
    )
    db.add(exp1)

    # ---------------- EXPERIENCE 2 ----------------
    exp2 = Experience(
        user_id=user.id,
        company="Smart Ecom Tech",
        role="Software Developer AI Intern",
        start_date="2025-09",
        end_date="2026-01",
        description="""
Designed and shipped AI-driven backend systems using OpenAI and Gemini APIs for automated image generation, 
computer vision workflows, and e-commerce content creation reducing manual product-listing effort by ~70%. 
Developed and deployed Shopline applications and automation pipelines using Python, Node.js, and Laravel; handled 
web scraping, data processing, and Linux production deployments end-to-end. 
Improved AI pipeline throughput through batch processing and prompt optimisation, cutting average inference latency 
on high-volume image processing tasks. 
Completed internship with a Letter of Recommendation from the Hiring Manager, recognising strong debugging skills, 
fast learning, and impactful delivery of AI automation solutions. 
"""
    )
    db.add(exp2)

    # ---------------- PROJECTS ----------------
    # ---------------- PROJECTS ----------------
    projects = [
        Project(
            user_id=user.id,
            name="AutoApply AI – Telegram Job Outreach Agent",
            description="""
    Built an end-to-end AI agent that monitors Telegram job channels 24/7, classifies messages with an LLM, extracts job details, and auto-generates personalised cold emails currently in active personal use, eliminating manual job-search effort entirely. 
    Implemented an async Python pipeline using Telethon for real-time message ingestion, achieving near-instant email outreach on new job postings. 
    Modular architecture supports pluggable classifiers and outreach templates, enabling rapid adaptation to different job categories. 
    """,
            tech="Python, FastAPI, Telethon, Redis, LLMs"
        ),
        Project(
            user_id=user.id,
            name="Multi-Agent CRM Intake Automation System",
            description="""
    Developed an enterprise-grade multi-agent system that ingests emails, PDFs, and structured data, classifies and routes them into CRM workflows — replacing a manual intake process entirely. 
    Leveraged LangChain for dynamic agent orchestration and context-aware data extraction, enabling intelligent routing without hard-coded rules. 
    Built with memory tracking, structured logging, and modular services; architecture scales horizontally for high-volume intake scenarios. 
    """,
            tech="LangChain, Flask, AI Agents"
        ),
        Project(
            user_id=user.id,
            name="AI-Powered E-commerce Automation Pipeline",
            description="""
  
    Built a fully automated backend pipeline that generates product copy, images, and mockups via multiple AI APIs and publishes listings directly to Shopify — zero manual intervention required. 
    Designed a multi-service architecture (Python, Node.js, PHP) orchestrating content generation, mockup rendering, and Shopify API publishing in a single scheduled pipeline. 
    Enabled end-to-end product generation at scale, supporting high-volume catalogue operations for e-commerce clients. 
    """,
            tech="Python, Node.js, PHP, Shopify API, AI APIs"
        )
    ]

    for p in projects:
        db.add(p)

    # ---------------- CERTIFICATIONS ----------------
    certs = [
        Certification(
            user_id=user.id,
            name="AWS Academy – Cloud Virtual Internship (EduSkills / AICTE)",
            year="2023"
        ),
        Certification(
            user_id=user.id,
            name="Bharat Intern – Machine Learning Virtual Internship",
            year="2023"
        )
    ]

    for c in certs:
        db.add(c)

    db.commit()

    print("✅ FULL RESUME SEEDED SUCCESSFULLY")

finally:
    db.close()