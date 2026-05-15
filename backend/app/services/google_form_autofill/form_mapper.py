import json
from app.services.google_form_autofill.llm import call_llm
import re
from datetime import datetime

def calculate_experience(profile):
    exps = profile.get("experience", [])
    total_months = 0

    for exp in exps:
        start = exp.get("start")
        end = exp.get("end")

        if not start:
            continue

        start_date = datetime.strptime(start, "%Y-%m")

        if end == "present" or end is None:
            end_date = datetime.now()
        else:
            end_date = datetime.strptime(end, "%Y-%m")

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
    else:
        return "5+ years"

def get_latest_experience(experiences):
    if not experiences:
        return None

    def parse_date(exp):
        end = exp.get("end")
        if end == "present":
            return datetime.now()
        return datetime.strptime(end, "%Y-%m")

    return sorted(experiences, key=parse_date, reverse=True)[0]
def build_llm_profile(profile):
    experiences = profile.get("experience", [])
    latest_exp = get_latest_experience(experiences)

    total_months = calculate_experience(profile)
    exp_bucket = experience_bucket(total_months)

    has_ai_exp = any(
        "ai" in (exp.get("role", "") + exp.get("description", "")).lower()
        for exp in experiences
    )

    return {
    "name": profile.get("name"),
    "email": profile.get("email"),
    "phone": profile.get("phone"),
    "location": profile.get("location"),

    "latest_company": latest_exp["company"] if latest_exp else "Fresher",
    "latest_role": latest_exp["role"] if latest_exp else "Fresher",

    "total_experience_months": total_months,
    "experience_bucket": exp_bucket,

    "has_ai_experience": has_ai_exp,

    "degree": profile.get("education", [{}])[0].get("degree"),
    "college": profile.get("education", [{}])[0].get("college"),

    # 🔥 ADD THESE
    "is_student": True,
    "is_intern": True,
    "primary_domain": "AI / Backend",

    "skills_summary": ", ".join(profile.get("skills", [])[:8]),

    "top_project": profile.get("projects", [{}])[0].get("name"),
    "project_summary": profile.get("projects", [{}])[0].get("description"),

    "github": profile.get("github"),
    "linkedin": profile.get("linkedin")
}
def smart_rule_engine(field, profile, compressed):
    label = field["label"].lower()
    options = field.get("options", [])
    prefs = profile.get("preferences", {})

    # 💰 CTC
    if "ctc" in label:
        return str(prefs.get("ctc_lpa", ""))

    # 💰 ECTC
    if "ectc" in label or "expected" in label:
        return str(prefs.get("expected_lpa", ""))

    # 💸 STIPEND
    if "stipend" in label:
        return str(prefs.get("stipend_per_month", ""))

    # ⏳ NOTICE PERIOD
    if "notice" in label:
        desired = prefs.get("notice_period", "Immediate")
        for opt in options:
            if desired.lower() in opt.lower():
                return opt
        return desired

    # 🎯 APPLYING ROLE
    if "applying for" in label:
        for opt in options:
            if "engineer" in opt.lower():
                return opt
        return options[0] if options else None
    # 📄 RESUME UPLOAD
    if "cv" in label or "resume" in label:
        return profile.get("resume_url")

    # 📍 LOCATION
    if "location" in label:
        for opt in options:
            if profile["location"].lower() in opt.lower():
                return opt
        return "Other" if "Other" in options else None

    # ✅ YES/NO
    if len(options) > 0 and "yes" in str(options).lower():

        if "relocate" in label:
            return "Yes" if prefs.get("relocate") else "No"

        if "office" in label:
            return "Yes" if prefs.get("work_from_office") else "No"

        if "client" in label or "users" in label:
            return "Yes" if compressed["total_experience_months"] > 0 else "No"

    return None
def map_form(fields, profile, context=""):

    compressed = build_llm_profile(profile)

    final_results = []
    remaining_fields = []

    # ✅ STEP A: RULE ENGINE FIRST
    for field in fields:
        ans = smart_rule_engine(field, profile, compressed)

        if ans:
            final_results.append({
                "field_id": field["id"],
                "value": ans
            })
        else:
            remaining_fields.append(field)

    # 🔥 STEP B: ONLY SEND REMAINING TO LLM
    if remaining_fields:
        prompt = f"""
You are an AI that fills job forms.

IMPORTANT:
- Only answer given fields
- Do NOT generate salary, notice period, yes/no

FIELDS:
{json.dumps(remaining_fields)}

PROFILE:
{json.dumps(compressed)}

CONTEXT:
{json.dumps({
    "projects": profile.get("projects", [])[:3],
    "skills": profile.get("skills", [])
})}

RULES:
- Always choose from options
- No guessing fixed values
- Text answers should be strong and specific

OUTPUT:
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
        except:
            match = re.search(r"\[.*\]", result, re.DOTALL)
            llm_results = json.loads(match.group(0)) if match else []

        final_results.extend(llm_results)

    return final_results