import pytest
from fastapi.testclient import TestClient
from app.core.deps import get_current_user

def test_get_stats_unauthorized(client: TestClient, free_user):
    # Override current user to be non-admin
    client.app.dependency_overrides[get_current_user] = lambda: free_user.id
    
    response = client.get("/admin/stats")
    assert response.status_code == 403
    assert response.json()["detail"] == "Not authorized"

def test_get_stats_authorized(client: TestClient, admin_user):
    # Override current user to be admin
    client.app.dependency_overrides[get_current_user] = lambda: admin_user.id
    
    response = client.get("/admin/stats")
    assert response.status_code == 200
    data = response.json()
    assert "totalUsers" in data
    assert "activeSubscriptions" in data

def test_update_user_plan_authorized(client: TestClient, admin_user, free_user, db_session):
    # Override current user to be admin
    client.app.dependency_overrides[get_current_user] = lambda: admin_user.id
    
    response = client.put(f"/admin/users/{free_user.id}/plan", json={"plan": "POWER"})
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    
    db_session.refresh(free_user)
    assert free_user.plan == "POWER"

def test_update_user_plan_unauthorized(client: TestClient, free_user):
    # Use non-admin
    client.app.dependency_overrides[get_current_user] = lambda: free_user.id
    
    response = client.put(f"/admin/users/{free_user.id}/plan", json={"plan": "POWER"})
    assert response.status_code == 403
