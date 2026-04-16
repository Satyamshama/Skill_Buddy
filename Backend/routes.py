from typing import Any, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from guide_service import generate_worker_guide
from history_service import history_service
from loader import get_workflow_by_id, load_workflows, save_workflow

router = APIRouter()


class WorkflowImportRequest(BaseModel):
    workflow: dict[str, Any]
    imported_by: Optional[str] = None


class HistoryCreateRequest(BaseModel):
    user_id: str = Field(min_length=1)
    workflow_id: str
    workflow_name: str
    completed_steps: int = Field(ge=0)
    total_steps: int = Field(ge=1)
    duration_seconds: int = Field(ge=0)


class AIWorkerGuideRequest(BaseModel):
    query: str = Field(min_length=5, max_length=2000)
    workflow_id: Optional[str] = None


@router.get("/workflows")
def get_workflows(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
):
    workflows = list(load_workflows().values())

    if search:
        needle = search.strip().lower()
        workflows = [
            wf for wf in workflows
            if needle in wf.get("displayName", "").lower()
            or needle in wf.get("description", "").lower()
            or needle in wf.get("category", "").lower()
        ]

    if category and category.lower() != "all":
        workflows = [wf for wf in workflows if wf.get("category", "").lower() == category.lower()]

    return workflows


@router.get("/workflows/{workflow_id}")
def get_workflow(workflow_id: str):
    workflow = get_workflow_by_id(workflow_id)
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    return workflow


@router.post("/workflows/import")
def import_workflow(payload: WorkflowImportRequest):
    try:
        saved = save_workflow(payload.workflow)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {
        "message": "Workflow imported successfully.",
        "workflow": saved,
        "imported_by": payload.imported_by,
    }


@router.post("/ai/guide")
def ai_worker_guide(payload: AIWorkerGuideRequest):
    workflow = get_workflow_by_id(payload.workflow_id) if payload.workflow_id else None
    answer = generate_worker_guide(payload.query, workflow)
    return {"answer": answer, "workflow_id": payload.workflow_id}


@router.get("/history")
def get_history(user_id: str = Query(..., min_length=1)):
    return history_service.list_records(user_id)


@router.post("/history")
def add_history(payload: HistoryCreateRequest):
    record = history_service.add_record(
        user_id=payload.user_id,
        workflow_id=payload.workflow_id,
        workflow_name=payload.workflow_name,
        completed_steps=payload.completed_steps,
        total_steps=payload.total_steps,
        duration_seconds=payload.duration_seconds,
    )
    return {"message": "History recorded.", "record": record}
