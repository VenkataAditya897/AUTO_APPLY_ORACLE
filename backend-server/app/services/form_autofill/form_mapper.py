import json
import re
from datetime import datetime

from app.services.form_autofill.llm import call_llm

def calculate_experience_months(profile):
    exps = profile.get("experience", [])
    total_months = 0

    for exp in exps:
        start = exp.get("start")
        end = exp.get("end")

        if not start:
            continue

        try:
            start_date = datetime.strptime(start, "%Y-%m")
        except Exception:
            continue

        if end == "present" or end is None:
            end_date = datetime.now()
        else:
            try:
                end_date = datetime.strptime(end, "%Y-%m")
            except Exception:
                continue

        diff = (end_date.year - start_date.year) * 12 + (end_date.month - start_date.month)
        total_months += max(diff, 0)

    return total_months


def experience_bucket(months):
    if months == 0:
        return "Fresher"
    elif months <= 24:
        return "1-2 years"
    elif months <= 60:
        return "3-5 years"
    return "5+ years"


def get_latest_experience(experiences):
    if not experiences:
        return None

    def parse_date(exp):
        end = exp.get("end")
        if end == "present":
            return datetime.now()
        try:
            return datetime.strptime(end, "%Y-%m")
        except Exception:
            return datetime.min

    return sorted(experiences, key=parse_date, reverse=True)[0]


def compact_text(text, limit=180):
    text = " ".join(str(text).split())
    if len(text) <= limit:
        return text
    return text[: limit - 3].rstrip() + "..."


def build_llm_profile(profile):
    experiences = profile.get("experience", [])
    latest_exp = get_latest_experience(experiences)

    total_months = calculate_experience_months(profile)
    exp_bucket = experience_bucket(total_months)

    has_ai_exp = any(
        "ai" in (exp.get("role", "") + " " + exp.get("description", "")).lower()
        for exp in experiences
    )

    education = profile.get("education", [{}])
    first_edu = education[0] if education else {}

    projects = profile.get("projects", [])
    compact_projects = []
    for p in projects[:3]:
        compact_projects.append({
            "name": p.get("name"),
            "description": compact_text(p.get("description", ""), 220),
            "tech": p.get("tech", [])[:5] if isinstance(p.get("tech", []), list) else p.get("tech", "")
        })

    compact_experiences = []
    for exp in experiences[:3]:
        compact_experiences.append({
            "company": exp.get("company"),
            "role": exp.get("role"),
            "period": f'{exp.get("start", "")} to {exp.get("end", "")}',
            "description": compact_text(exp.get("description", ""), 220)
        })

    return {
        "name": profile.get("name"),
        "email": profile.get("email"),
        "phone": profile.get("phone"),
        "location": profile.get("location"),
        "gender": profile.get("gender", "Male"),
        "linkedin": profile.get("linkedin"),
        "github": profile.get("github"),
        "resume_url": profile.get("resume_url"),

        "latest_company": latest_exp.get("company") if latest_exp else "Fresher",
        "latest_role": latest_exp.get("role") if latest_exp else "Fresher",
        "total_experience_months": total_months,
        "experience_bucket": exp_bucket,
        "has_ai_experience": has_ai_exp,

        "degree": first_edu.get("degree"),
        "college": first_edu.get("college"),
        "gpa": first_edu.get("gpa"),

        "skills": profile.get("skills", []),
        "skills_summary": ", ".join(profile.get("skills", [])[:16]),

        "projects": compact_projects,
        "experiences": compact_experiences,

        "legal": profile.get("legal", {}),
        "preferences": profile.get("preferences", {}),
        "meta": profile.get("meta", {})
    }


def smart_rule_engine(field, profile, compressed):
    label = (field.get("label") or "").lower()
    options = field.get("options", [])
    prefs = profile.get("preferences", {})
    legal = profile.get("legal", {})

    if "g-recaptcha" in label or "captcha" in label:
        return None

    if "resume" in label or "cv" in label:
        field_type = (field.get("type") or "").lower()

        # 🚫 STRICT: NEVER touch upload fields
        if "file" in field_type:
            return None

        # 🚫 ALSO skip hidden/system fields
        if "upload" in label:
            return None

        # ✅ ONLY paste link in text-like fields
        if field_type in ["text", "textarea", "email", "url", "string"]:
            return profile.get("resume_url")

        return None

    if "name" in label and "company" not in label:
        return profile.get("name")

    if "email" in label or "e-mail" in label:
        return profile.get("email")

    if "phone" in label or "contact" in label:
        return profile.get("phone")

    if "location" in label or "city" in label or "current location" in label:
        if options:
            for opt in options:
                if profile.get("location", "").lower() in opt.lower():
                    return opt
            for opt in options:
                if "other" in opt.lower():
                    return opt
        return profile.get("location")
    # 📍 ZIP CODE (FORCE CORRECT)
    if "zip" in label or "pincode" in label or "postal" in label:
        return "500088"

    # 🎓 GRADUATION YEAR
    if "graduation" in label or "year of graduation" in label or "passout" in label:
        return "2025"

    if "linkedin" in label:
        return profile.get("linkedin")

    if "github" in label:
        return profile.get("github")
    if "resume link" in label or "portfolio link" in label:
        return profile.get("resume_url")

    if "portfolio" in label:
        return profile.get("resume_url") or profile.get("github") or profile.get("linkedin") or "N/A"

    if "twitter" in label:
        return profile.get("twitter") or "N/A"

    if "current company" in label or "current organization" in label or "current employer" in label:
        return compressed.get("latest_company") or "Fresher"

    if "where did you hear" in label or "how did you hear" in label or "source" in label or "referral" in label:
        preferred_sources = ["LinkedIn", "Glassdoor", "Naukri", "Company Website"]
        for preferred in preferred_sources:
            for opt in options:
                if preferred.lower() in opt.lower():
                    return opt
        return options[0] if options else "LinkedIn"

    if "ctc" in label:
        return str(prefs.get("ctc_lpa", "4"))

    if "ectc" in label or "expected ctc" in label or "expected salary" in label or "expected compensation" in label:
        return str(prefs.get("expected_lpa", "8"))

    if "notice" in label:
        desired = prefs.get("notice_period", "Immediate")
        if options:
            for opt in options:
                if desired.lower() in opt.lower():
                    return opt
            for opt in options:
                if "immediate" in opt.lower():
                    return opt
            return options[0]
        return desired

    if "relocate" in label or "work from office" in label or "on-site" in label or "office" in label:
        if options:
            target = "Yes" if prefs.get("work_from_office", True) or prefs.get("relocate", True) else "No"
            for opt in options:
                if target.lower() in opt.lower():
                    return opt
            return options[0]
        return "Yes" if prefs.get("work_from_office", True) or prefs.get("relocate", True) else "No"

    if "sponsor" in label or "visa" in label or "work permit" in label or "authorized" in label:
        if "sponsor" in label or "visa" in label or "work permit" in label:
            return "No" if not legal.get("require_sponsorship", False) else "Yes"
        return "Yes" if legal.get("authorized_to_work", True) else "No"

    if "citizen" in label or "passport issuing authority" in label:
        if "not a citizen" in label:
            return "Not applicable"
        return "Yes" if legal.get("citizen_india", True) else "No"

    if "government" in label or "prominent government" in label:
        return "No" if not legal.get("government_position", False) else "Yes"

    if "family" in label or "close personal relationship" in label or "relationship with" in label:
        return "No" if not legal.get("has_family_in_company", False) else "Yes"

    if "worked for american express" in label or "employed by" in label or "worked in the company before" in label:
        return "No" if not legal.get("worked_in_company_before", False) else "Yes"

    if "conflict" in label or "independence" in label:
        return "No" if not legal.get("has_conflict_of_interest", False) else "Yes"

    if "disability" in label:
        return "No" if not legal.get("has_disability", False) else "Yes"

    if "additional paid" in label or "additional unpaid work" in label or "second job" in label:
        return "No" if not legal.get("additional_work", False) else "Yes"

    if "gender" in label or "sex" in label:
        return profile.get("gender", "Male")

    if "current company" in label and compressed.get("latest_company"):
        return compressed["latest_company"]

    return None


def map_form(fields, profile, context=""):
    compressed = build_llm_profile(profile)

    final_results = []
    remaining_fields = []

    for field in fields:
        ans = smart_rule_engine(field, profile, compressed)

        if ans is not None and ans != "":
            final_results.append({
                "field_id": field["id"],
                "value": ans
            })
        else:
            remaining_fields.append(field)

    if remaining_fields:
        prompt = f"""
You are an AI that fills job application forms.

Return ONLY valid JSON.

FIELDS:
{json.dumps(remaining_fields)}

PROFILE:
{json.dumps(compressed)}

CONTEXT:
{json.dumps({
    "projects": compressed.get("projects", []),
    "experiences": compressed.get("experiences", []),
    "skills": compressed.get("skills", []),
    "legal": compressed.get("legal", {}),
    "preferences": compressed.get("preferences", {}),
    "meta": compressed.get("meta", {})
})}
RULES:
- Use exact option text when options are provided.
- If the field is about a personal detail, use the profile value.
- If the field asks where you heard about the company, prefer LinkedIn, then Glassdoor, then Naukri, then Company Website.
- If the field asks for additional information or tell us about yourself, write 2-4 short professional lines using the profile experience/projects.
- If the field is legal/compliance/sponsorship/citizenship/government/family/conflict, use the legal object.
- If portfolio is asked, use GitHub if no portfolio link exists.
- If Twitter is asked, return N/A if no Twitter exists.
- Never leave a required field blank.
- If truly unknown, return N/A.
- If USER_HINT is provided, modify the answer accordingly.
- Keep it concise and improved.

OUTPUT FORMAT:
[
  {{
    "field_id": "field_0",
    "value": "answer"
  }}
]
"""
        print(prompt)
        print("--------------")
        result = call_llm(prompt)
        print(result)

        try:
            llm_results = json.loads(result)
        except Exception:
            match = re.search(r"\[.*\]", result, re.DOTALL)
            llm_results = json.loads(match.group(0)) if match else []

        final_results.extend(llm_results)

    return final_results

def generate_single_field_answer(profile, field, user_hint=""):
    compressed = build_llm_profile(profile)

    prompt = f"""
You are a HIGH-QUALITY job application assistant.

You are answering ONE specific field for a REAL candidate.

FIELD TO ANSWER:
{json.dumps(field)}


CANDIDATE PROFILE:
Name: {compressed.get("name")}
Role: {compressed.get("latest_role")}
Company: {compressed.get("latest_company")}
Experience: {compressed.get("experience_bucket")}
Skills: {compressed.get("skills_summary")}

Top Project:
{compressed.get("top_project")} - {compressed.get("project_summary")}

FULL CONTEXT:
Projects: {json.dumps(compressed.get("projects", []))}
Experience: {json.dumps(compressed.get("experiences", []))}

USER INSTRUCTION:
{user_hint}

STRICT RULES:
- Use ONLY candidate data (no generic answers)
- Sound like a REAL person (not AI)
- Be SPECIFIC (mention tech, work, projects)
- No fluff like "I am passionate"
- Keep answer concise and strong
- If user_hint exists → FOLLOW IT STRICTLY
- If field has options → match EXACT option
- If unknown → return "N/A"

OUTPUT FORMAT (ONLY JSON):
{{
  "value": "answer"
}}
"""

    result = call_llm(prompt)

    try:
        data = json.loads(result)
        return data.get("value", "")
    except Exception:
        match = re.search(r"\{.*\}", result, re.DOTALL)
        if match:
            try:
                data = json.loads(match.group(0))
                return data.get("value", "")
            except Exception:
                return ""
        return ""