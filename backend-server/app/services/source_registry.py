from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.models.processed_source import ProcessedSource

class SourceRegistry:
    @staticmethod
    def is_processed(db: Session, source_url: str) -> bool:
        """Returns True if the source_url has already been processed."""
        if not source_url:
            return False
        return db.query(ProcessedSource).filter(ProcessedSource.source_url == source_url).first() is not None

    @staticmethod
    def mark_processed(db: Session, source_url: str, status: str):
        """
        Marks a source_url as processed with the given status.
        If it already exists, updates the status.
        """
        if not source_url:
            return

        existing = db.query(ProcessedSource).filter(ProcessedSource.source_url == source_url).first()
        if existing:
            existing.status = status
        else:
            new_source = ProcessedSource(source_url=source_url, status=status)
            db.add(new_source)
        
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
