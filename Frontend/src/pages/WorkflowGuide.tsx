import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, Download, Loader2, Printer } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { addHistoryRecord, getWorkflowById } from "@/lib/api";
import { WorkflowGuide } from "@/types/app";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

function toDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

const WorkflowGuidePage = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [workflow, setWorkflow] = useState<WorkflowGuide | null>(null);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [startAt, setStartAt] = useState<number>(Date.now());
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setLoadError("");
    setWorkflow(null);
    getWorkflowById(id)
      .then((data) => {
        setWorkflow(data);
        setChecked(
          data.steps.reduce(
            (acc, step) => ({ ...acc, [step.id]: false }),
            {} as Record<string, boolean>,
          ),
        );
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : "Unable to load this workflow.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const completedCount = useMemo(
    () => Object.values(checked).filter(Boolean).length,
    [checked],
  );

  const downloadGuide = () => {
    if (!workflow) return;
    const guideText = [
      `Workflow: ${workflow.displayName}`,
      `Category: ${workflow.category}`,
      "",
      `Description: ${workflow.description}`,
      "",
      "Steps:",
      ...workflow.steps.map(
        (step, index) =>
          `${index + 1}. ${step.label}\n   - ${step.instruction}\n   - Estimated: ${step.estimatedDuration}s`,
      ),
    ].join("\n");
    const blob = new Blob([guideText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${workflow.id}_guide.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const markComplete = async () => {
    if (!workflow || !user) return;
    setSaving(true);
    setMessage("");
    const durationSeconds = Math.max(0, Math.floor((Date.now() - startAt) / 1000));
    try {
      await addHistoryRecord({
        user_id: user.id,
        workflow_id: workflow.id,
        workflow_name: workflow.displayName,
        completed_steps: completedCount,
        total_steps: workflow.steps.length,
        duration_seconds: durationSeconds,
      });
      setMessage("Session saved to history.");
      setStartAt(Date.now());
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to save history.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 flex justify-center">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (!workflow) {
    return (
      <div className="p-8">
        <Card className="p-8 text-center space-y-3">
          <p className="font-medium">{loadError || "Workflow not found."}</p>
          {id && !loadError && (
            <p className="text-sm text-muted-foreground">
              The workflow id <span className="font-mono">{id}</span> is not available in the current backend data.
            </p>
          )}
          <Button onClick={() => navigate("/workflows")}>Back to Library</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <Card className="p-6 print:shadow-none print:border-none">
        <p className="text-xs uppercase text-muted-foreground">{workflow.category}</p>
        <h1 className="text-2xl md:text-3xl font-semibold mt-1 font-['Space_Grotesk']">{workflow.displayName}</h1>
        <p className="mt-2 text-muted-foreground">{workflow.description}</p>

        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />
            Print Guide
          </Button>
          <Button variant="outline" onClick={downloadGuide}>
            <Download className="h-4 w-4 mr-2" />
            Download Guide
          </Button>
          <Button onClick={markComplete} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
            Save Session
          </Button>
        </div>
        {message && <p className="mt-3 text-sm text-muted-foreground print:hidden">{message}</p>}
      </Card>

      <Card className="p-6 print:shadow-none print:border-none">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Step Checklist</h2>
          <p className="text-sm text-muted-foreground">
            {completedCount}/{workflow.steps.length} completed
          </p>
        </div>
        <div className="mt-4 space-y-3">
          {workflow.steps.map((step, index) => (
            <div key={step.id} className="rounded-lg border p-4">
              <div className="flex items-start gap-3">
                <Checkbox
                  checked={checked[step.id] || false}
                  onCheckedChange={(value) =>
                    setChecked((prev) => ({ ...prev, [step.id]: Boolean(value) }))
                  }
                  className="mt-1 print:hidden"
                />
                <div>
                  <p className="font-medium">
                    {index + 1}. {step.label}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">{step.instruction}</p>
                  <p className="text-xs text-muted-foreground mt-2">Estimated: {toDuration(step.estimatedDuration)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default WorkflowGuidePage;
