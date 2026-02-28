import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable, Dict


_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="smarttender-job")
_jobs: Dict[str, Dict[str, Any]] = {}
_lock = threading.Lock()


def enqueue(name: str, fn: Callable, *args, **kwargs) -> str:
    job_id = str(uuid.uuid4())
    with _lock:
        _jobs[job_id] = {
            "id": job_id,
            "name": name,
            "status": "queued",
            "created_at": time.time(),
            "started_at": None,
            "finished_at": None,
            "error": None,
            "result": None,
        }

    def _run():
        with _lock:
            _jobs[job_id]["status"] = "running"
            _jobs[job_id]["started_at"] = time.time()
        try:
            result = fn(*args, **kwargs)
            with _lock:
                _jobs[job_id]["status"] = "done"
                _jobs[job_id]["result"] = result
                _jobs[job_id]["finished_at"] = time.time()
        except Exception as e:
            with _lock:
                _jobs[job_id]["status"] = "failed"
                _jobs[job_id]["error"] = str(e)
                _jobs[job_id]["finished_at"] = time.time()

    _executor.submit(_run)
    return job_id


def get_job(job_id: str):
    with _lock:
        return _jobs.get(job_id)


def list_jobs(limit: int = 50):
    with _lock:
        values = list(_jobs.values())
    values.sort(key=lambda j: j.get("created_at", 0), reverse=True)
    return values[:limit]
