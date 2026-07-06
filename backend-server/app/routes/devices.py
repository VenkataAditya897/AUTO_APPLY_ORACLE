from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session
from datetime import datetime
from pydantic import BaseModel

from app.core.db import get_db
from app.models.device import Device
from app.core.security import get_current_user
from app.models.user import User

router = APIRouter()

class DeviceRegisterRequest(BaseModel):
    fcm_token: str
    platform: str = "android"
    device_name: str = None

@router.post("/register")
def register_device(
    request: DeviceRegisterRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Check if the token already exists
    device = db.query(Device).filter(Device.fcm_token == request.fcm_token).first()
    
    if device:
        # Update user and last_seen if it already exists (e.g., user changed accounts on same device)
        device.user_id = current_user.id
        device.platform = request.platform
        device.device_name = request.device_name
        device.last_seen = datetime.utcnow()
    else:
        # Create new device
        device = Device(
            user_id=current_user.id,
            fcm_token=request.fcm_token,
            platform=request.platform,
            device_name=request.device_name,
            last_seen=datetime.utcnow()
        )
        db.add(device)

    db.commit()
    return {"status": "success", "message": "Device registered successfully"}
