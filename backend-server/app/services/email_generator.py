from groq import Groq, AuthenticationError, PermissionDeniedError, RateLimitError
import json
import re


def extract_json_from_response(content: str) -> dict | None:
    """
    Attempt to extract a JSON object from a model response that may contain:
    - Pure JSON                          (Strategy 1 — fast path)
    - ```json ... ``` fenced blocks      (Strategy 2)
    - Generic ``` ... ``` fenced blocks  (Strategy 3)
    - JSON embedded anywhere in text     (Strategy 4 — first { ... last })

    Returns the parsed dict if it contains a "body" key, else None.
    Logs a warning for each failed strategy to aid debugging.
    """
    if not content or not isinstance(content, str):
        return None

    stripped = content.strip()

    # ── Strategy 1: Pure JSON (fast path) ────────────────────────────────────
    try:
        parsed = json.loads(stripped)
        if isinstance(parsed, dict) and "body" in parsed:
            return parsed
    except json.JSONDecodeError:
        pass  # Fall through to next strategy

    # ── Strategy 2: Strip ```json ... ``` fences ─────────────────────────────
    json_fence_match = re.search(r"```json\s*([\s\S]*?)```", stripped, re.IGNORECASE)
    if json_fence_match:
        candidate = json_fence_match.group(1).strip()
        try:
            parsed = json.loads(candidate)
            if isinstance(parsed, dict) and "body" in parsed:
                return parsed
        except json.JSONDecodeError as e:
            print(f"⚠️ email_generator: ```json fence extraction failed: {e}")

    # ── Strategy 3: Strip generic ``` ... ``` fences ─────────────────────────
    generic_fence_match = re.search(r"```\s*([\s\S]*?)```", stripped)
    if generic_fence_match:
        candidate = generic_fence_match.group(1).strip()
        try:
            parsed = json.loads(candidate)
            if isinstance(parsed, dict) and "body" in parsed:
                return parsed
        except json.JSONDecodeError as e:
            print(f"⚠️ email_generator: generic fence extraction failed: {e}")

    # ── Strategy 4: First { ... last } substring ─────────────────────────────
    first_brace = stripped.find("{")
    last_brace = stripped.rfind("}")
    if first_brace != -1 and last_brace > first_brace:
        candidate = stripped[first_brace:last_brace + 1]
        try:
            parsed = json.loads(candidate)
            if isinstance(parsed, dict) and "body" in parsed:
                return parsed
        except json.JSONDecodeError as e:
            print(f"⚠️ email_generator: brace-extraction failed: {e}")

    return None


BANNED = ["relevant technologies", "excited to apply", "ready to contribute immediately", "keen to join"]


def _is_valid(data: dict) -> bool:
    body = data.get("body", "")
    if not isinstance(body, str):
        return False
    body = body.lower()
    words = len(body.split())
    return 90 <= words <= 170 and not any(phrase in body for phrase in BANNED)


def generate_email(context, job_text, groq_api_key: str):
    """
    Generate a job application email using the user's own GROQ API key.
    """
    client = Groq(api_key=groq_api_key)

    prompt = f"""
You write job application emails for a real candidate. Output must read like a sharp
human wrote it in 2 minutes, not like a template.

Return STRICT JSON only:
{{"subject": "...", "body": "..."}}

=== CANDIDATE ===
Name: {context['name']}
Current role: {context['current_role']}
Total experience: {context['total_experience']}

Skills that match this job: {context['matched_skills']}
Other skills (use only if clearly supported by experience below): {context['other_skills']}

Experience (newest first; this is the ONLY source of truth for claims):
{context['experience']}

Relevant projects:
{context['projects']}

=== JOB POST ===
{job_text}

=== HOW TO WRITE THE EMAIL ===
Step 1 (silently): Identify the job's role title and its top 3 requirements.
Step 2 (silently): Find the candidate's experience or project that best proves those
requirements. Prefer the CURRENT ROLE if it is relevant; otherwise the most recent
role that is. If the current role is not relevant, still mention it in one clause
("I'm currently working on X at Y"), then build the email around the relevant one.
Step 3: Write the email.

STRUCTURE (body, 120-150 words total, paragraphs separated by blank lines):
1. "Dear Hiring Manager,"
2. Opening (1-2 sentences): who I am + my CURRENT role/company + total experience,
     tied directly to the job's role title. Do not use filler like "relevant technologies".
3. Proof (2-3 sentences): ONE or TWO concrete things I built or did, with the real tool
     names and a real result from the experience text above. Pick the ones that match the
     job's requirements. Use numbers only if they appear in the experience text.
4. Fit (1 sentence): name the specific thing in THIS job that I match
     (a requirement from the job post), not a generic statement.
5. Close (1 sentence): offer to share more or discuss, include resume attached.
6. "Regards,\\n{context['name']}"

HARD RULES:
- Every claim must be directly supported by the Experience or Projects text above.
    Never invent tools, tasks, metrics, or responsibilities.
- Do NOT list skills just because they appear in the skills list. Mention a tool only if
    the experience text shows I used it AND the job asks for it or something close.
- Mention at most 5 technologies in total.
- If the job is a poor match for my background, be honest: highlight the closest real
    work and transferable engineering skills (APIs, data pipelines, debugging, production
    ownership). Do not pretend to have the job's stack.
- Banned phrases: "I am excited to apply", "hands-on experience in relevant technologies",
    "ready to contribute immediately", "keen to join", "sharpened my problem-solving",
    "aligns with my background", "passionate", "dynamic", "leverage".
- No city, country, or location.
- Use plain, simple English. Short sentences. First person. No bullet points.
- Do not copy sentences from the experience text; rewrite them naturally.

SUBJECT: "Application for <exact role title from the job post>"
    (add " - {context['name']}" at the end).

OUTPUT: JSON only, no explanation, no markdown fences.
"""

    for attempt in range(5):
        try:
            response = client.chat.completions.create(
                model="openai/gpt-oss-120b",
                messages=[
                    {"role": "system", "content": "You generate professional job emails in JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                top_p=0.9
            )

            content = response.choices[0].message.content
            data = extract_json_from_response(content)

            if data and _is_valid(data):
                return data

            print(f"⚠️ email_generator: attempt {attempt + 1}/5 failed validation or JSON extraction. "
                  f"Raw content snippet: {repr(content[:300])}")
        
        except (AuthenticationError, PermissionDeniedError, RateLimitError) as e:
            print(f"⚠️ email_generator: Invalid key or quota exhausted: {e}")
            raise ValueError("REVOKE_GROQ_KEY")
        except Exception as e:
            print(f"⚠️ email_generator: attempt {attempt + 1}/5 API error: {e}")

    # If all 5 attempts fail, raise an error instead of falling back
    raise ValueError("Failed to generate a valid JSON email after 5 attempts.")