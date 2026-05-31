import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
from app.core.deps import get_current_user

def test_create_order_success(client: TestClient, free_user):
    client.app.dependency_overrides[get_current_user] = lambda: free_user.id
    
    with patch("app.routes.payments.get_razorpay_client") as mock_get_client:
        mock_client = MagicMock()
        # Mock Razorpay order creation
        mock_client.order.create.return_value = {"id": "order_mock123"}
        mock_get_client.return_value = mock_client
        
        response = client.post("/payments/create-order", json={"plan": "PRO"})
        assert response.status_code == 200
        data = response.json()
        assert data["order_id"] == "order_mock123"
        assert data["amount"] == 29900
        
        # Verify it called Razorpay with correct amount
        mock_client.order.create.assert_called_once_with({
            "amount": 29900,
            "currency": "INR",
            "receipt": f"receipt_user_{free_user.id}_PRO",
            "payment_capture": "1"
        })

def test_create_order_invalid_plan(client: TestClient, free_user):
    client.app.dependency_overrides[get_current_user] = lambda: free_user.id
    
    response = client.post("/payments/create-order", json={"plan": "INVALID_PLAN"})
    assert response.status_code == 400

def test_verify_payment_success(client: TestClient, free_user, db_session):
    client.app.dependency_overrides[get_current_user] = lambda: free_user.id
    
    with patch("app.routes.payments.get_razorpay_client") as mock_get_client:
        mock_client = MagicMock()
        # verify_payment_signature does not return anything on success, just completes
        mock_client.utility.verify_payment_signature.return_value = None
        mock_get_client.return_value = mock_client
        
        response = client.post("/payments/verify-payment", json={
            "razorpay_order_id": "order_mock123",
            "razorpay_payment_id": "pay_mock123",
            "razorpay_signature": "sig_mock123",
            "plan": "PRO"
        })
        
        assert response.status_code == 200
        assert response.json()["status"] == "success"
        
        # Check if plan actually upgraded in DB
        db_session.refresh(free_user)
        assert free_user.plan == "PRO"
