import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Vercel's filesystem is read-only apart from /tmp.
if os.getenv("VERCEL"):
    DATABASE_URL = "sqlite:////tmp/clearread.db"
else:
    DATABASE_URL = "sqlite:///./clearread.db"

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
