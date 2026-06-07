from groq import Groq
import json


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

    try:
        return json.loads(content)
    except Exception:
        return {
            "subject": "Application for Opportunity",
            "body": content
        }