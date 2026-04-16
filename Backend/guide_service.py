import json
import os
from pathlib import Path
from typing import Optional
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile"
BACKEND_DIR = Path(__file__).resolve().parent
ENV_FILE = BACKEND_DIR / ".env"


def _load_local_env() -> None:
    if not ENV_FILE.exists():
        return

    for raw_line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key:
            os.environ.setdefault(key, value)


_load_local_env()


def _clean_request(query: str) -> str:
    text = " ".join(query.strip().split())
    fillers = [
        "hello,",
        "hello",
        "hi,",
        "hi",
        "i want",
        "give me",
        "can you",
        "please",
    ]
    lower = text.lower()
    for filler in fillers:
        if lower.startswith(filler):
            text = text[len(filler):].strip(" ,.")
            lower = text.lower()
    return text or query.strip()


def _context_steps(workflow: Optional[dict]) -> list[str]:
    if not workflow:
        return []
    steps: list[str] = []
    for idx, step in enumerate(workflow.get("steps", []), start=1):
        label = step.get("label") or step.get("name") or f"Step {idx}"
        instruction = step.get("instruction", "")
        steps.append(f"- {label}: {instruction}")
    return steps


def _format_workflow_context(workflow: Optional[dict]) -> str:
    if not workflow:
        return "No matching predefined workflow context was provided."

    lines = [
        f"Workflow: {workflow.get('displayName', workflow.get('name', 'Unknown'))}",
        f"Category: {workflow.get('category', 'General')}",
        "Steps:",
    ]
    for idx, step in enumerate(workflow.get("steps", []), start=1):
        lines.append(f"{idx}. {step.get('label', step.get('name', f'Step {idx}'))}: {step.get('instruction', '')}")
    return "\n".join(lines)


def _fallback_guide(query: str, workflow: Optional[dict]) -> str:
    request = _clean_request(query)
    title = workflow.get("displayName") if workflow else request.title()
    context_steps = _context_steps(workflow)
    tools = [
        "- Required material for the task",
        "- Measuring tool or reference sample",
        "- Clean workspace and waste cloth",
        "- Basic protective equipment suitable for the job",
    ]
    if workflow:
        step_tools = sorted({
            tool
            for step in workflow.get("steps", [])
            for tool in step.get("tools", [])
            if tool
        })
        if step_tools:
            tools = [f"- {tool}" for tool in step_tools]

    step_lines = context_steps or [
        "- Confirm exactly what output is required before starting.",
        "- Arrange materials and tools in the order you will use them.",
        "- Do one small action at a time and check the result before moving on.",
        "- Keep the finish, size, alignment, or print quality consistent from start to end.",
        "- Clean the final piece and the work area before handing over the job.",
    ]

    return (
        f"## {title}\n\n"
        f"**Task understood:** {request}\n\n"
        "### Tools Needed\n"
        f"{chr(10).join(tools)}\n\n"
        "### Safety Checklist\n"
        "- Inspect your tools and materials before starting.\n"
        "- Keep hands, clothing, and the work surface clean and dry.\n"
        "- Stop immediately if the machine, tool, or material behaves unusually.\n\n"
        "### Step-by-Step Instructions\n"
        f"{chr(10).join(step_lines)}\n\n"
        "### Common Mistakes to Avoid\n"
        "- Starting without confirming the size, pattern, or final requirement.\n"
        "- Using the wrong material, wrong setting, or uneven pressure.\n"
        "- Rushing the finishing check and missing defects.\n\n"
        "### Final Quality Check\n"
        "- Check that the final output matches the required design or purpose.\n"
        "- Check edges, alignment, finish, and cleanliness.\n"
        "- Confirm the workspace is clean and ready for the next task."
    )


def generate_worker_guide(query: str, workflow: Optional[dict] = None) -> str:
    api_key = (
        os.getenv("GROQ_API_KEY")
        or os.getenv("groq_api_key")
        or os.getenv("API_KEY")
        or os.getenv("api_key")
        or ""
    ).strip()
    model = (
        os.getenv("GROQ_MODEL")
        or os.getenv("groq_model")
        or DEFAULT_GROQ_MODEL
    ).strip() or DEFAULT_GROQ_MODEL
    if not api_key:
        return _fallback_guide(query, workflow)

    system_prompt = (
        "You are Skill Buddy, an industrial training assistant for workers and technicians. "
        "Write practical, specific, worker-friendly guidance in plain English. "
        "Do not give generic filler. Infer the likely task carefully from the user request and workflow context. "
        "If the request is ambiguous, make the most reasonable assumption and state it briefly as 'Task understood'. "
        "Use exactly these markdown sections in this order: "
        "## Title, "
        "**Task understood:** one sentence, "
        "### Tools Needed, "
        "### Safety Checklist, "
        "### Step-by-Step Instructions, "
        "### Common Mistakes to Avoid, "
        "### Final Quality Check. "
        "Under each section use short bullet points only. "
        "Give 4 to 7 concrete step bullets. "
        "Avoid disclaimers, avoid repeating the user prompt, and avoid saying no context was provided."
    )
    user_prompt = (
        f"Worker question: {query}\n\n"
        f"Known workflow context:\n{_format_workflow_context(workflow)}\n\n"
        "Return a useful guide the worker can follow immediately."
    )
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.3,
    }
    request = Request(
        GROQ_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urlopen(request, timeout=20) as response:
            raw = json.loads(response.read().decode("utf-8"))
        return raw["choices"][0]["message"]["content"]
    except (HTTPError, URLError, TimeoutError, KeyError, ValueError):
        return _fallback_guide(query, workflow)
