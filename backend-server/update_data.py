from app.core.db import SessionLocal
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import Skill
from app.models.experience import Experience
from app.models.project import Project
from app.models.education import Education
from app.models.certification import Certification

db = SessionLocal()

try:
    # ---------------- USER ----------------
    # Get the EXISTING user.
    # Password is NOT changed.
    user = db.query(User).filter(
        User.email == "venkataaditya897@gmail.com"
    ).first()

    if not user:
        raise Exception(
            "❌ User with email venkataaditya897@gmail.com not found"
        )

    print(f"✅ Using existing user ID: {user.id}")
    print("🔒 Existing password will NOT be changed")

    # ---------------- PROFILE ----------------
    profile = Profile(
        user_id=user.id,
        first_name="Venkata",
        last_name="Aditya Gopalapuram",
        phone="8978057144",
        location="Hyderabad",
        linkedin="https://www.linkedin.com/in/venkata-aditya-gopalapuram-05442626a/",
        github="https://github.com/VenkataAditya897",
        total_experience="0 years 10 months"
    )
    db.add(profile)

    # ---------------- SKILLS ----------------
    skills = [
        # AI Engineering
        "LLMs",
        "LangChain",
        "CrewAI",
        "Model Context Protocol (MCP)",
        "RAG",
        "Prompt Engineering",
        "OpenAI API",
        "Gemini API",
        "Vector Databases",
        "Langfuse",
        "N8N",

        # Languages
        "Python",
        "Java",
        "JavaScript",
        "SQL",
        "C",

        # Backend
        "FastAPI",
        "Flask",
        "Django",
        "REST APIs",
        "OAuth 2.0",
        "JWT",
        "PostgreSQL",
        "Redis",
        "MySQL",
        "MongoDB",

        # Cloud & DevOps
        "Oracle Cloud",
        "Databricks",
        "JFrog Artifactory",
        "Docker",
        "Podman",
        "Linux",
        "Git",
        "CI/CD",

        # Other
        "React",
        "Node.js",
        "Playwright",
        "OpenCV",

        # Computer Science
        "Data Structures & Algorithms",
        "Object-Oriented Programming",
        "System Design"
    ]

    for s in skills:
        db.add(
            Skill(
                user_id=user.id,
                name=s
            )
        )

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
        company="Eli Lilly Services India Pvt Ltd",
        role="CTI Data Intern – AI Agent Systems",
        start_date="2026-08",
        end_date="Present",
        description="""
Building and deploying AI agent systems using the Model Context Protocol (MCP) to automate manual workflows for internal teams, orchestrating LLM agents across enterprise services and platforms.

Migrating data pipelines from AWS Glue to Databricks, writing SQL for data transformation and validation and contributing to pipeline logic in PySpark.

Partnering cross-functionally with engineering teams to identify manual, repetitive processes and replace them with agentic AI solutions at enterprise scale.
"""
    )
    db.add(exp1)

    # ---------------- EXPERIENCE 2 ----------------
    exp2 = Experience(
        user_id=user.id,
        company="Tekisho Infotech Pvt Ltd",
        role="AI Innovation Associate Intern",
        start_date="2026-03",
        end_date="2026-07",
        description="""
Engineered multi-agent AI workflows using LangChain and n8n, enabling autonomous task decomposition and parallel agent execution, while optimizing prompt engineering across multiple LLMs to improve output consistency and reduce iteration cycles.

Built and integrated end-to-end AI applications with FastAPI, connecting RAG pipelines, vector databases, and production services for enterprise AI use cases.

Used Langfuse for LLM observability and tracing, monitoring agent performance and debugging production output quality.

Recognized as Best Performer Intern for delivering production-ready AI solutions and high-impact engineering contributions.
"""
    )
    db.add(exp2)

    # ---------------- EXPERIENCE 3 ----------------
    exp3 = Experience(
        user_id=user.id,
        company="Smart Ecom Tech",
        role="Software Developer – AI Intern",
        start_date="2025-09",
        end_date="2026-01",
        description="""
Designed, built, and deployed AI-powered backend systems using OpenAI and Gemini APIs for image generation, computer vision, and e-commerce automation, reducing manual product-listing effort by 70%.

Developed Shopline applications and automation pipelines using Python, Node.js, Laravel, Playwright, browser automation, web scraping, data processing, and Linux production deployments while improving AI pipeline throughput through batch processing and prompt optimization.

Completed the internship with a Letter of Recommendation from the Hiring Manager for strong debugging, rapid learning, impactful AI automation delivery, and consistent ownership of production engineering tasks.
"""
    )
    db.add(exp3)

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
    # No certifications added because none are present
    # in the current resume data.

    # ---------------- COMMIT ----------------
    db.commit()

    print("")
    print("==========================================")
    print("✅ FULL RESUME SEEDED SUCCESSFULLY")
    print("==========================================")
    print(f"User ID: {user.id}")
    print(f"Email: {user.email}")
    print("🔒 Password: UNCHANGED")
    print("==========================================")

except Exception as e:
    db.rollback()
    print(f"❌ ERROR: {e}")
    raise

finally:
    db.close()