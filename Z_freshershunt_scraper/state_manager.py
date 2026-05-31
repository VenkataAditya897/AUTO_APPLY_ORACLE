import os

LAST_ID_FILE = "data/last_message_id.txt"


def get_last_message_id():
    if not os.path.exists(LAST_ID_FILE):
        return 0

    try:
        with open(LAST_ID_FILE, "r") as f:
            return int(f.read().strip())
    except:
        return 0


def save_last_message_id(message_id):
    os.makedirs("data", exist_ok=True)

    with open(LAST_ID_FILE, "w") as f:
        f.write(str(message_id))