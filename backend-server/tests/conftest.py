import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import sys
import os

# Add backend to path so app modules can be imported
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.core.db import get_db
from app.models.base import Base
from app.core.deps import get_current_user
from app.models.user import User
from app.models.profile import Profile
from app.models.telegram_account import TelegramAccount

from sqlalchemy.ext.compiler import compiles
from sqlalchemy.dialects.postgresql import ARRAY

@compiles(ARRAY, 'sqlite')
def compile_array(element, compiler, **kw):
    return "JSON"

from sqlalchemy.pool import StaticPool

# Use an in-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="function")
def db_session():
    # Create tables
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        # Drop tables after test
        Base.metadata.drop_all(bind=engine)

@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    # Clear overrides after test
    app.dependency_overrides.clear()

@pytest.fixture
def admin_user(db_session):
    user = User(email=os.getenv("ADMIN_USERNAME", "admin@autoapply.ai"), plan="PRO")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture
def free_user(db_session):
    user = User(email="free@user.com", plan="FREE")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user

@pytest.fixture
def pro_user(db_session):
    user = User(email="pro@user.com", plan="PRO")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user
