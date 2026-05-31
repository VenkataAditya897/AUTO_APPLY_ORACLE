import pytest
from fastapi.testclient import TestClient
from app.core.deps import get_current_user
from app.models.user_channel import UserChannel

def test_free_plan_channel_limit(client: TestClient, free_user, db_session):
    client.app.dependency_overrides[get_current_user] = lambda: free_user.id
    
    # Add first channel - Should succeed
    res1 = client.post("/telegram/add-channel?channel=jobsearch1")
    assert res1.status_code == 200
    
    count = db_session.query(UserChannel).filter_by(user_id=free_user.id).count()
    assert count == 1
    
    # Add second channel - Should fail (FREE plan limit is 1)
    res2 = client.post("/telegram/add-channel?channel=jobsearch2")
    assert res2.status_code == 403
    assert "Free plan is limited to 1 Telegram channel" in res2.json()["detail"]

def test_pro_plan_channel_limit(client: TestClient, pro_user, db_session):
    client.app.dependency_overrides[get_current_user] = lambda: pro_user.id
    
    # Add 5 channels - Should succeed
    for i in range(5):
        res = client.post(f"/telegram/add-channel?channel=projobsearch{i}")
        assert res.status_code == 200
        
    count = db_session.query(UserChannel).filter_by(user_id=pro_user.id).count()
    assert count == 5
    
    # Add 6th channel - Should fail (PRO plan limit is 5)
    res6 = client.post("/telegram/add-channel?channel=projobsearch_extra")
    assert res6.status_code == 403
    assert "Pro plan is limited to 5 Telegram channels" in res6.json()["detail"]
