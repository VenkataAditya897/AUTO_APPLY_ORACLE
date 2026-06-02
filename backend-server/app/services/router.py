from app.models.job import Job
from app.services.linkedin_generator import generate_linkedin_message

def route_message(db, classified, telegram_msg, eligible_users):
    jobs = []
    
    for user in eligible_users:
        existing = db.query(Job).filter_by(
            message_id=telegram_msg.id,
            user_id=user.id
        ).first()

        if existing:
            continue
            
        job = Job(
            user_id=user.id,
            message_id=telegram_msg.id,
            type=classified.type,
            emails=classified.emails,
            phones=classified.phones,
            links=classified.links,
            message_text=telegram_msg.message_text
        )
        db.add(job)
        jobs.append(job)

    db.commit()
    for job in jobs:
        db.refresh(job)

    return jobs