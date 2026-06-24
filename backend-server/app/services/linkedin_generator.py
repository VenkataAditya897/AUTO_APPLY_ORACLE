from groq import Groq, AuthenticationError, PermissionDeniedError, RateLimitError
from app.services.context_builder import build_context


def generate_linkedin_message(context, job_text, groq_api_key: str, name=None):
    """
    Generate a LinkedIn outreach message using the user's own GROQ API key.
    """
    client = Groq(api_key=groq_api_key)

    prompt = f"""
Write a concise LinkedIn outreach message for a job opportunity.

GREETING RULE:
- If a clean first name is provided → use ONLY the first name (e.g., "Hi Abhishek,")
- If the name looks invalid or contains numbers → ignore it and use "Hi,"
- Never use full names or usernames
- There will never be any number of special characters in name use only one name from the persons name thats it

STRICT FORMAT (follow exactly):

Hi [senders name]

I came across your post regarding the [role]. I have experience in [relevant skills/tools] and have worked on [1 specific real task or project]. I would be interested in exploring this opportunity.

Here is my LinkedIn profile:
{context['linkedin']}

Here is my GitHub:
{context['github']}

Thanks  
{context['name']}

RULES:
- 5–6 lines total (including spacing)
- Natural, human tone (not robotic)
- DO NOT exaggerate experience
- Mention only 1–2 relevant skills/tools
- Mention 1 real task (APIs, backend, automation, etc.)
- If job is not strongly related → keep it general and honest
- DO NOT include emojis
- DO NOT include subject line
- DO NOT include "Dear Hiring Manager"

CANDIDATE:
Name: {context['name']}
Skills: {context['skills']}
Experience: {context['experience']}

JOB:
{job_text}

OUTPUT:
Only the final message text. No explanation.
"""

    try:
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": "You write structured LinkedIn outreach messages."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.4,
            top_p=0.9
        )
        return response.choices[0].message.content.strip()
    except (AuthenticationError, PermissionDeniedError, RateLimitError):
        raise ValueError("REVOKE_GROQ_KEY")