from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings
import sys

db_url = settings.DATABASE_URL
engine_args = {}

if db_url.startswith("sqlite"):
    engine_args["connect_args"] = {"check_same_thread": False}

print(f"Attempting to connect to database: {db_url}")

try:
    engine = create_engine(db_url, **engine_args)
    # Validate connection quickly
    with engine.connect() as conn:
        pass
    print("Database connection successful.")
except Exception as e:
    print(f"WARNING: Database connection failed for {db_url} due to error: {e}", file=sys.stderr)
    if not db_url.startswith("sqlite"):
        print("Falling back to local SQLite database (sqlite:///./student_management.db) for development.", file=sys.stderr)
        fallback_url = "sqlite:///./student_management.db"
        engine = create_engine(fallback_url, connect_args={"check_same_thread": False})
        print("SQLite connection initialized.")
    else:
        raise e

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
