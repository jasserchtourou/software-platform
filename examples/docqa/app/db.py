from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

engine = create_engine("sqlite:///./docqa.db")
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    """Parent class of every database table class."""


def get_db():
    """Open one database session per request, always close it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
