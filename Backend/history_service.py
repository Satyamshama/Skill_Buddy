import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import List
from uuid import uuid4

BACKEND_DIR = Path(__file__).resolve().parent
DATA_DIR = BACKEND_DIR / "storage" / "data"
HISTORY_FILE = DATA_DIR / "guide_history.json"


class HistoryService:
    def __init__(self):
        self._lock = threading.Lock()
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        if not HISTORY_FILE.exists():
            HISTORY_FILE.write_text("[]", encoding="utf-8")

    def _read(self) -> list:
        try:
            return json.loads(HISTORY_FILE.read_text(encoding="utf-8"))
        except Exception:
            return []

    def _write(self, payload: list) -> None:
        HISTORY_FILE.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    def add_record(
        self,
        user_id: str,
        workflow_id: str,
        workflow_name: str,
        completed_steps: int,
        total_steps: int,
        duration_seconds: int,
    ) -> dict:
        record = {
            "id": f"hist_{uuid4().hex[:12]}",
            "user_id": user_id,
            "workflow_id": workflow_id,
            "workflow_name": workflow_name,
            "completed_steps": completed_steps,
            "total_steps": total_steps,
            "duration_seconds": max(duration_seconds, 0),
            "completed_at": datetime.now(timezone.utc).isoformat(),
        }

        with self._lock:
            current = self._read()
            current.append(record)
            self._write(current)

        return record

    def list_records(self, user_id: str) -> List[dict]:
        records = [r for r in self._read() if r.get("user_id") == user_id]
        records.sort(key=lambda item: item.get("completed_at", ""), reverse=True)
        return records


history_service = HistoryService()
