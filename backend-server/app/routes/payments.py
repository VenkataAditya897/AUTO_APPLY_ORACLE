from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
import os
import razorpay
from typing import Dict, Any

from app.core.db import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.payment import Payment

router = APIRouter()

# Pricing Constants
PLAN_PRICES = {
    "PRO": 299 * 100, # Razorpay expects amount in paise (1 INR = 100 paise)
    "POWER": 999 * 100
}

class OrderRequest(BaseModel):
    plan: str

class VerificationRequest(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    plan: str

def get_razorpay_client():
    key_id = os.getenv("RAZORPAY_KEY_ID")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET")
    
    if not key_id or not key_secret:
        raise HTTPException(status_code=500, detail="Razorpay keys are not configured on the server")
        
    return razorpay.Client(auth=(key_id, key_secret))

@router.post("/create-order")
def create_order(
    request: OrderRequest,
    user_id: int = Depends(get_current_user)
):
    if request.plan not in PLAN_PRICES:
        raise HTTPException(status_code=400, detail="Invalid plan selected")
        
    amount = PLAN_PRICES[request.plan]
    client = get_razorpay_client()
    
    try:
        # Create Order in Razorpay
        order = client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": f"receipt_user_{user_id}_{request.plan}",
            "payment_capture": "1" # Auto capture
        })
        return {
            "order_id": order["id"],
            "amount": amount,
            "currency": "INR"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create order: {str(e)}")


@router.post("/verify-payment")
def verify_payment(
    request: VerificationRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(get_current_user)
):
    if request.plan not in PLAN_PRICES:
        raise HTTPException(status_code=400, detail="Invalid plan selected")
        
    client = get_razorpay_client()
    
    try:
        # Verify Signature
        client.utility.verify_payment_signature({
            'razorpay_order_id': request.razorpay_order_id,
            'razorpay_payment_id': request.razorpay_payment_id,
            'razorpay_signature': request.razorpay_signature
        })
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid payment signature")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Payment verification failed: {str(e)}")

    # Upgrade User
    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Create Payment record
    payment = Payment(
        user_id=user.id,
        amount=PLAN_PRICES[request.plan],
        plan=request.plan,
        razorpay_order_id=request.razorpay_order_id,
        razorpay_payment_id=request.razorpay_payment_id
    )
    db.add(payment)
        
    user.plan = request.plan
    db.commit()
    
    return {"status": "success", "message": f"Successfully upgraded to {request.plan} plan"}
