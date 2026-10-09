import re
from datetime import datetime


def _parse_date(value: str):
    if not value:
        return datetime.min
    if value.strip().lower() == "present":
        return datetime.now()
    try:
        return datetime.strptime(value, "%Y") if len(value) == 4 else datetime.strptime(value, "%Y-%m")
    except Exception:
        return datetime.min


def _tokens(text: str) -> set:
    return {word for word in re.findall(r"[a-zA-Z\+\#\.]+", text.lower()) if len(word) > 2}


def _best_paragraphs(description: str, job_tokens: set, n: int = 2) -> str:
    """Keep only the n paragraphs of a role that best match the job."""
    paragraphs = [paragraph.strip() for paragraph in description.strip().split("\n\n") if paragraph.strip()]
    scored = sorted(paragraphs, key=lambda paragraph: len(_tokens(paragraph) & job_tokens), reverse=True)[:n]
    return "\n".join(f"- {paragraph}" for paragraph in scored)


def _plural(count, word):
    return f"{count} {word}" if count == 1 else f"{count} {word}s"

def calculate_total_experience(experiences):
    total_months = 0

    for exp in experiences:
        try:
            if len(exp.start_date) == 4:
                start = datetime.strptime(exp.start_date, "%Y")
            else:
                start = datetime.strptime(exp.start_date, "%Y-%m")

            if exp.end_date.lower() == "present":
                end = datetime.now()
            elif len(exp.end_date) == 4:
                end = datetime.strptime(exp.end_date, "%Y")
            else:
                end = datetime.strptime(exp.end_date, "%Y-%m")

            months = (end.year - start.year) * 12 + (end.month - start.month)
            total_months += max(months, 0)

        except:
            continue

    years = total_months // 12
    months = total_months % 12

    return total_months, f"{years} years {months} months"


def build_context(user_data, job_text: str):
    profile = user_data.get("profile")
    if not profile:
        raise ValueError("User profile not found")

    job_lower = job_text.lower()
    job_tokens = _tokens(job_text)
    all_skills = [skill.name for skill in user_data["skills"]]
    matched_skills = [skill for skill in all_skills if skill.lower() in job_lower]
    other_skills = [skill for skill in all_skills if skill not in matched_skills]

    experiences = sorted(
        user_data["experience"],
        key=lambda experience: _parse_date(experience.start_date),
        reverse=True,
    )[:3]
    experience_list = []
    past_role_labeled = False
    for experience in experiences:
        is_current = experience.end_date and experience.end_date.strip().lower() == "present"
        if is_current:
            label = "CURRENT ROLE"
        elif not past_role_labeled:
            label = "MOST RECENT PAST ROLE"
            past_role_labeled = True
        else:
            label = "EARLIER ROLE"
        experience_list.append(
            f"[{label}] {experience.role} at {experience.company} "
            f"({experience.start_date} to {experience.end_date})\n"
            f"{_best_paragraphs(experience.description, job_tokens, n=2)}"
        )

    projects = sorted(
        user_data["projects"],
        key=lambda project: len(_tokens(project.description + " " + (project.tech or "")) & job_tokens),
        reverse=True,
    )[:2]
    project_list = [
        f"{project.name} [{project.tech or ''}]\n"
        f"{_best_paragraphs(project.description, job_tokens, n=1)}"
        for project in projects
    ]

    total_months, _ = calculate_total_experience(user_data["experience"])
    years, months = divmod(total_months, 12)
    total_exp_text = ", ".join(
        value for value in [_plural(years, "year") if years else "", _plural(months, "month") if months else ""] if value
    ) or "less than a month"
    current = next(
        (experience for experience in experiences if experience.end_date and experience.end_date.strip().lower() == "present"),
        experiences[0] if experiences else None,
    )

    return {
        "name": f"{profile.first_name} {profile.last_name or ''}".strip(),
        "email": user_data["email"],
        "linkedin": profile.linkedin or "",
        "github": profile.github or "",
        "current_role": f"{current.role} at {current.company}" if current else "",
        "matched_skills": ", ".join(matched_skills) or "None directly listed in job",
        "other_skills": ", ".join(other_skills),
        "experience": "\n\n".join(experience_list),
        "projects": "\n\n".join(project_list),
        "total_experience": total_exp_text,
        "total_experience_months": total_months,
    }