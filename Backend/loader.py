import json
import re
from pathlib import Path
from typing import Dict, Optional

BACKEND_DIR = Path(__file__).resolve().parent
WORKFLOW_DIR = BACKEND_DIR / "workflows"


def _normalize_workflow(data: dict) -> Optional[dict]:
    workflow_id = data.get("id") or data.get("workflow_name") or data.get("name")
    if not workflow_id:
        return None

    steps = data.get("steps", [])
    normalized_steps = []
    for index, step in enumerate(steps, start=1):
        label = step.get("label") or step.get("name") or f"Step {index}"
        instruction = step.get("instruction") or step.get("description") or ""
        normalized_steps.append({
            "id": step.get("id") or step.get("name") or f"step_{index}",
            "name": step.get("name") or step.get("id") or f"step_{index}",
            "label": label,
            "description": step.get("description") or instruction,
            "instruction": instruction,
            "tools": step.get("tools", []),
            "estimatedDuration": step.get("estimatedDuration", 20),
        })

    return {
        "id": workflow_id,
        "name": data.get("name") or workflow_id,
        "displayName": data.get("displayName") or data.get("name") or workflow_id.replace("_", " ").title(),
        "description": data.get("description") or "Step-by-step workflow guide for workers.",
        "icon": data.get("icon") or "Wrench",
        "category": data.get("category") or "General",
        "steps": normalized_steps,
    }


def load_workflows() -> Dict[str, dict]:
    workflows: Dict[str, dict] = {}
    WORKFLOW_DIR.mkdir(parents=True, exist_ok=True)

    for path in sorted(WORKFLOW_DIR.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            normalized = _normalize_workflow(data)
            if normalized:
                workflows[normalized["id"]] = normalized
        except Exception as exc:
            print(f"Error loading workflow {path.name}: {exc}")

    return workflows


def get_workflow_by_id(workflow_id: str) -> Optional[dict]:
    return load_workflows().get(workflow_id)


def save_workflow(workflow_data: dict) -> dict:
    normalized = _normalize_workflow(workflow_data)
    if not normalized:
        raise ValueError("Workflow must include id/name/workflow_name.")

    safe_id = re.sub(r"[^a-zA-Z0-9_-]", "_", normalized["id"]).strip("_").lower() or "workflow"
    output_path = WORKFLOW_DIR / f"{safe_id}.json"
    output_path.write_text(json.dumps(normalized, indent=2), encoding="utf-8")
    return normalized
