from app.models.telegram_message import TelegramMessage
from app.models.classified_message import ClassifiedMessage
from app.services.classifier import classify_message
from app.services.router import route_message
from app.queue import push_job


def process_incoming_message(
    db,
    text: str,
    source: str,
    eligible_users,
    telegram_id=None,
    user_id=1,
    source_type="telegram"
):
    # ---------- SAVE ----------
    db_msg = None

    if telegram_id:
        existing_msg = db.query(TelegramMessage).filter_by(
            telegram_id=telegram_id,
            user_id=user_id
        ).first()

        if existing_msg:
            db_msg = existing_msg

    if not db_msg:
        db_msg = TelegramMessage(
            user_id=user_id,
            telegram_id=telegram_id,
            message_text=text,
            source=source,
            raw_data={}
        )

        db.add(db_msg)
        db.commit()
        db.refresh(db_msg)

    # ---------- CLASSIFY ----------
    result = classify_message(text)

    classified = ClassifiedMessage(
        message_id=db_msg.id,
        type=result["type"],
        emails=result["emails"],
        phones=result["phones"],
        links=result["links"]
    )

    db.add(classified)
    db.commit()
    db.refresh(classified)

    # ---------- ROUTE ----------
    jobs = route_message(
        db,
        classified,
        db_msg,
        eligible_users
    )

    # ---------- REDIS ----------
    for job in jobs:
        push_job({
            "job_id": job.id,
            "type": job.type
        })

    return jobs