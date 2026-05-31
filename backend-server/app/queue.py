import json
import os
import time
from upstash_redis import Redis
from dotenv import load_dotenv

load_dotenv()

r = Redis(
    url=os.getenv("UPSTASH_REDIS_REST_URL"),
    token=os.getenv("UPSTASH_REDIS_REST_TOKEN")
)

def push_job(job):
    queue_name = f"jobs:{job['type']}"
    try:
        r.lpush(queue_name, json.dumps(job))
    except Exception as e:
        print(f"❌ Redis push error: {e}")

def pop_job(job_type):
    queue_name = f"jobs:{job_type}"
    try:
        job = r.rpop(queue_name)
        if job:
            return json.loads(job)
        return None
    except Exception as e:
        print(f"❌ Redis pop error: {e}")
        time.sleep(1)
        return None