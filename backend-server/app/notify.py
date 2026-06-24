import requests

def notify_frontend(user_id: int):
    try:
        requests.post("http://127.0.0.1:8000/ws/notify", json={
            "user_id": user_id,
            "message": {"type": "UPDATE"}
        }, timeout=3)
    except Exception as e:
        print(f"Failed to notify frontend for user {user_id}: {e}")
