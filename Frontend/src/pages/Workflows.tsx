import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FileJson, Filter, Loader2, Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getWorkflows, importWorkflow } from "@/lib/api";
import { WorkflowGuide } from "@/types/app";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";

const Workflows = () => {
  const { user } = useAuth();
  const [workflows, setWorkflows] = useState<WorkflowGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [jsonText, setJsonText] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [importLoading, setImportLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const data = await getWorkflows();
      setWorkflows(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const categories = useMemo(() => {
    const unique = new Set(workflows.map((wf) => wf.category).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [workflows]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return workflows.filter((wf) => {
      const matchesCategory = category === "All" || wf.category === category;
      const matchesSearch =
        !needle ||
        wf.displayName.toLowerCase().includes(needle) ||
        wf.description.toLowerCase().includes(needle) ||
        wf.category.toLowerCase().includes(needle);
      return matchesCategory && matchesSearch;
    });
  }, [workflows, search, category]);

  const onImport = async () => {
    if (!user) return;
    setImportMessage("");
    setImportLoading(true);
    try {
      const parsed = JSON.parse(jsonText);
      await importWorkflow(parsed, user.id);
      setImportMessage("Workflow JSON imported successfully.");
      setJsonText("");
      await refresh();
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : "Unable to import workflow JSON.");
    } finally {
      setImportLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold font-['Space_Grotesk']">Workflow Library</h1>
          <p className="text-muted-foreground">Search, filter, and open practical guides for workers.</p>
        </div>
        <Badge variant="secondary">{filtered.length} results</Badge>
      </div>

      <Card className="p-4">
        <div className="grid md:grid-cols-[1fr_auto] gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Search by workflow title, category or description..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            <Filter className="h-4 w-4 text-muted-foreground" />
            {categories.map((item) => (
              <Button
                key={item}
                variant={item === category ? "default" : "outline"}
                size="sm"
                onClick={() => setCategory(item)}
              >
                {item}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin" />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((workflow) => (
            <Card key={workflow.id} className="p-5 flex flex-col gap-4">
              <div>
                <p className="text-xs uppercase text-muted-foreground">{workflow.category}</p>
                <h3 className="text-lg font-semibold mt-1">{workflow.displayName}</h3>
                <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{workflow.description}</p>
              </div>
              <div className="text-sm text-muted-foreground">{workflow.steps.length} steps</div>
              <Button asChild className="w-full">
                <Link to={`/workflows/${workflow.id}`}>Open Guide</Link>
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Card className="p-5">
        <h2 className="font-semibold flex items-center gap-2">
          <FileJson className="h-4 w-4 text-primary" />
          Import Workflow JSON
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Paste a workflow JSON to quickly add new process guides to your library.
        </p>
        <Textarea
          className="mt-3 min-h-40 font-mono text-xs"
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='{"id":"new_workflow","displayName":"...","steps":[...]}'
        />
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={onImport} disabled={importLoading || !jsonText.trim()}>
            {importLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Import JSON"}
          </Button>
          {importMessage && <p className="text-sm text-muted-foreground">{importMessage}</p>}
        </div>
      </Card>
    </div>
  );
};

export default Workflows;
