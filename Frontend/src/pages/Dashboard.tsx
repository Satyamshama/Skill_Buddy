import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock3, Layers3, MessageSquareText, Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getHistory, getWorkflows } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GuideHistoryRecord, WorkflowGuide } from "@/types/app";

const Dashboard = () => {
  const { user } = useAuth();
  const [workflows, setWorkflows] = useState<WorkflowGuide[]>([]);
  const [history, setHistory] = useState<GuideHistoryRecord[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getWorkflows().then(setWorkflows).catch(() => setWorkflows([]));
  }, []);

  useEffect(() => {
    if (!user) return;
    getHistory(user.id).then(setHistory).catch(() => setHistory([]));
  }, [user]);

  const filtered = useMemo(() => {
    if (!search.trim()) return workflows.slice(0, 6);
    const needle = search.toLowerCase();
    return workflows
      .filter(
        (wf) =>
          wf.displayName.toLowerCase().includes(needle) ||
          wf.category.toLowerCase().includes(needle) ||
          wf.description.toLowerCase().includes(needle),
      )
      .slice(0, 6);
  }, [search, workflows]);

  const completedCount = history.filter((item) => item.completed_steps >= item.total_steps).length;
  const totalPracticeMinutes = Math.floor(
    history.reduce((sum, item) => sum + item.duration_seconds, 0) / 60,
  );

  return (
    <div className="p-6 md:p-8 space-y-7 max-w-7xl mx-auto">
      <section className="rounded-2xl p-7 border bg-[linear-gradient(120deg,rgba(16,35,42,0.42),rgba(61,77,85,0.28),rgba(181,136,99,0.2))]">
        <p className="text-sm text-muted-foreground">Welcome, {user?.name || "Worker"}</p>
        <h1 className="text-3xl md:text-4xl font-semibold mt-1 font-['Space_Grotesk']">
          Skill Buddy Guidance Hub
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl">
          Follow ready-made workflow guides, search by trade, and ask AI support when a new field task comes up.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/workflows">Open Workflow Library</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/assistant">Ask AI Helper</Link>
          </Button>
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Total Workflows</p>
          <p className="text-3xl mt-2 font-semibold">{workflows.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Completed Sessions</p>
          <p className="text-3xl mt-2 font-semibold">{completedCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Practice Time</p>
          <p className="text-3xl mt-2 font-semibold">{totalPracticeMinutes} min</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">History Entries</p>
          <p className="text-3xl mt-2 font-semibold">{history.length}</p>
        </Card>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-xl font-semibold font-['Space_Grotesk']">Quick Workflow Access</h2>
            <p className="text-sm text-muted-foreground">Search and jump straight into a step-by-step guide.</p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              placeholder="Search electrical, welding, lab..."
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((workflow) => (
            <Card key={workflow.id} className="p-5 flex flex-col gap-4">
              <div>
                <p className="text-xs uppercase text-muted-foreground">{workflow.category}</p>
                <h3 className="text-lg font-semibold mt-1">{workflow.displayName}</h3>
                <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{workflow.description}</p>
              </div>
              <div className="text-sm text-muted-foreground flex items-center gap-3">
                <Layers3 className="h-4 w-4" />
                {workflow.steps.length} steps
              </div>
              <Button asChild variant="outline" className="justify-between">
                <Link to={`/workflows/${workflow.id}`}>
                  Open Guide
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="font-semibold flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-primary" />
            Recent Sessions
          </h3>
          <div className="mt-3 space-y-3">
            {history.slice(0, 4).map((item) => (
              <div key={item.id} className="rounded-lg border p-3 text-sm">
                <p className="font-medium">{item.workflow_name}</p>
                <p className="text-muted-foreground">
                  {item.completed_steps}/{item.total_steps} steps • {Math.floor(item.duration_seconds / 60)} min
                </p>
              </div>
            ))}
            {history.length === 0 && <p className="text-sm text-muted-foreground">No completed guides yet.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-primary" />
            Need a New Workflow?
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            Ask the AI Helper to generate a worker-safe guide when your required task is not in the library.
          </p>
          <Button asChild className="mt-4">
            <Link to="/assistant">Open AI Helper</Link>
          </Button>
        </Card>
      </section>
    </div>
  );
};

export default Dashboard;
