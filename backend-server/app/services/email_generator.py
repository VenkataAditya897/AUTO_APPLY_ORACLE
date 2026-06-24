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


def generate_email(context, job_text, groq_api_key: str):
    """
    Generate a job application email using the user's own GROQ API key.
    """
    client = Groq(api_key=groq_api_key)

    prompt = f"""
Write a professional job application email.

Return STRICT JSON:
{{
  "subject": "...",
  "body": "..."
}}

RULES:
- Natural human tone
- 110–140 words
- 3–4 short paragraphs using \\n\\n
- No location (city/country)
- No "I am excited to apply"
- No fake metrics or exaggeration
- Clear, simple English

CONTENT:
Name: {context['name']}
Skills: {context['skills']}
Experience: {context['experience']}
Total Experience: {context['total_experience']}

JOB:
{job_text}

JOB MATCHING:
- Compare job role with candidate experience

IF related:
  → Use specific tools + real work (e.g., FastAPI, LangChain, APIs)

IF NOT related:
  → Do NOT fake experience
  → Do NOT mention irrelevant tools
  → Focus on transferable skills, learning, and problem-solving

REQUIREMENTS:
- Mention tools ONLY if relevant to the job
- Include at least 1 real task (APIs, pipelines, automation, etc.)
- Keep it concise, no long explanations

SUBJECT:
- "Application for [Role]" (add location only if explicitly required)

FORMAT:

Dear Hiring Manager,\\n\\n
I'm {context['name']}, currently working with hands-on experience in relevant technologies.\\n\\n
[2-3 lines about relevant experience and skills]\\n\\n
I'm interested in this role as it aligns with my background.\\n\\n
Thank you for your time and consideration.\\n\\n
Regards,\\n
{context['name']}

OUTPUT:
Only JSON. No explanation.
"""

    for attempt in range(5):
        try:
            response = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You generate professional job emails in JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.4,
                top_p=0.9
            )

            content = response.choices[0].message.content
            data = extract_json_from_response(content)

            if data:
                return data

            print(f"⚠️ email_generator: attempt {attempt + 1}/5 failed to extract JSON. "
                  f"Raw content snippet: {repr(content[:300])}")
        
        except (AuthenticationError, PermissionDeniedError, RateLimitError) as e:
            print(f"⚠️ email_generator: Invalid key or quota exhausted: {e}")
            raise ValueError("REVOKE_GROQ_KEY")
        except Exception as e:
            print(f"⚠️ email_generator: attempt {attempt + 1}/5 API error: {e}")

    # If all 5 attempts fail, raise an error instead of falling back
    raise ValueError("Failed to generate a valid JSON email after 5 attempts.")