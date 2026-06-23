import json
import os
import time
import redis
from dotenv import load_dotenv

load_dotenv()

# Initialize standard local Redis
try:
    r = redis.Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379"), decode_responses=True)
    r.ping()
    print("SUCCESS: Successfully connected to local Redis")
except Exception as e:
    print(f"WARNING: Redis connection warning: {e}. Ensure Redis is running locally.")
    # Initialize anyway so the app doesn't crash, it will fail gracefully on push/pop
    r = redis.Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379"), decode_responses=True)

def push_job(job):
    queue_name = f"jobs:{job['type']}"
    try:
        r.lpush(queue_name, json.dumps(job))
    except Exception as e:
        print(f"ERROR: Redis push error: {e}")

def pop_job(job_type):
    queue_name = f"jobs:{job_type}"
    try:
        job = r.rpop(queue_name)
        if job:
            return json.loads(job)
        return None
    except Exception as e:
        print(f"ERROR: Redis pop error: {e}")
        time.sleep(1)
        return None