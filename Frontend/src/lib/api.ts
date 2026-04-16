import { AuthUser, GuideHistoryRecord, WorkflowGuide } from "@/types/app";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function parseJsonOrThrow(response: Response) {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload?.detail || payload?.message || "Request failed";
    throw new Error(String(detail));
  }
  return payload;
}

async function apiFetch(path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };

  try {
    return await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch (error) {
    throw new Error(`Backend API is not reachable on ${API_BASE}. Please start the backend server.`);
  }
}

export async function getWorkflows(search?: string, category?: string) {
  const params = new URLSearchParams();
  if (search?.trim()) params.set("search", search.trim());
  if (category?.trim()) params.set("category", category.trim());
  const suffix = params.toString() ? `?${params.toString()}` : "";

  const res = await apiFetch(`/workflows${suffix}`, { method: "GET" });
  return parseJsonOrThrow(res) as Promise<WorkflowGuide[]>;
}

export async function getWorkflowById(id: string) {
  const res = await apiFetch(`/workflows/${id}`, { method: "GET" });
  return parseJsonOrThrow(res) as Promise<WorkflowGuide>;
}

export async function importWorkflow(workflow: object, importedBy?: AuthUser["id"]) {
  const res = await apiFetch("/workflows/import", {
    method: "POST",
    body: JSON.stringify({ workflow, imported_by: importedBy ?? null }),
  });
  return parseJsonOrThrow(res) as Promise<{ message: string; workflow: WorkflowGuide }>;
}

export async function getHistory(userId: string) {
  const encodedUserId = encodeURIComponent(userId);
  const res = await apiFetch(`/history?user_id=${encodedUserId}`, { method: "GET" });
  return parseJsonOrThrow(res) as Promise<GuideHistoryRecord[]>;
}

export async function addHistoryRecord(
  payload: {
    user_id: string;
    workflow_id: string;
    workflow_name: string;
    completed_steps: number;
    total_steps: number;
    duration_seconds: number;
  },
) {
  const res = await apiFetch("/history", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res) as Promise<{ message: string; record: GuideHistoryRecord }>;
}

export async function askAiGuide(query: string, workflowId?: string) {
  const res = await apiFetch("/ai/guide", {
    method: "POST",
    body: JSON.stringify({
      query,
      workflow_id: workflowId || null,
    }),
  });
  return parseJsonOrThrow(res) as Promise<{ answer: string }>;
}
