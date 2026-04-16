import { FormEvent, useEffect, useMemo, useState } from "react";
import { Loader2, SendHorizontal, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { askAiGuide, getWorkflows } from "@/lib/api";
import { ChatMessage, WorkflowGuide } from "@/types/app";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const renderAssistantContent = (content: string) => {
  const lines = content.split("\n").map((line) => line.trim()).filter((line, index, arr) => !(line === "" && arr[index - 1] === ""));
  const blocks: JSX.Element[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];

    if (line.startsWith("## ")) {
      blocks.push(
        <h3 key={`h2-${i}`} className="text-lg font-semibold mt-1">
          {line.replace(/^##\s+/, "")}
        </h3>,
      );
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push(
        <h4 key={`h3-${i}`} className="text-sm font-semibold uppercase tracking-wide text-foreground/80 mt-4">
          {line.replace(/^###\s+/, "")}
        </h4>,
      );
      continue;
    }

    if (line.startsWith("- ")) {
      const items = [line.replace(/^- /, "")];
      while (i + 1 < lines.length && lines[i + 1].startsWith("- ")) {
        i += 1;
        items.push(lines[i].replace(/^- /, ""));
      }
      blocks.push(
        <ul key={`list-${i}`} className="space-y-2 pl-5 list-disc">
          {items.map((item, index) => (
            <li key={`${i}-${index}`} className="leading-relaxed">
              {item}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    if (line.startsWith("**") && line.endsWith("**")) {
      blocks.push(
        <p key={`strong-${i}`} className="font-medium">
          {line.replace(/^\*\*|\*\*$/g, "")}
        </p>,
      );
      continue;
    }

    if (line.startsWith("**") && line.includes(":**")) {
      const [label, ...rest] = line.split(":");
      blocks.push(
        <p key={`label-${i}`} className="leading-relaxed">
          <span className="font-medium">{label.replace(/\*\*/g, "")}:</span>
          {rest.length ? ` ${rest.join(":").replace(/^\*\*\s*/, "")}` : ""}
        </p>,
      );
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {line}
      </p>,
    );
  }

  return <div className="space-y-3">{blocks}</div>;
};

const AIHelperPage = () => {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [workflowId, setWorkflowId] = useState("none");
  const [workflows, setWorkflows] = useState<WorkflowGuide[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Ask any field-task question. I will return a practical worker guide with tools, safety checklist, steps, common mistakes, and final quality checks.",
      createdAt: new Date().toISOString(),
    },
  ]);

  useEffect(() => {
    getWorkflows().then(setWorkflows).catch(() => setWorkflows([]));
  }, []);

  const selectedWorkflow = useMemo(
    () => workflows.find((wf) => wf.id === workflowId),
    [workflows, workflowId],
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!user || !query.trim()) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      content: query.trim(),
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setSubmitting(true);
    setQuery("");

    try {
      const result = await askAiGuide(userMsg.content, workflowId === "none" ? undefined : workflowId);
      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: result.answer,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        content: err instanceof Error ? err.message : "Unable to generate guide right now.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold font-['Space_Grotesk']">AI Worker Helper</h1>
        <p className="text-muted-foreground mt-1">
          Ask for any workflow guidance. Keep prompts specific for stronger step-by-step answers.
        </p>
      </div>

      <Card className="p-4">
        <div className="grid md:grid-cols-[300px_1fr] gap-3 items-start">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Optional workflow context</p>
            <Select value={workflowId} onValueChange={setWorkflowId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose workflow context" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No predefined workflow</SelectItem>
                {workflows.map((workflow) => (
                  <SelectItem key={workflow.id} value={workflow.id}>
                    {workflow.displayName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedWorkflow && (
              <p className="mt-2 text-xs text-muted-foreground">Context: {selectedWorkflow.category}</p>
            )}
          </div>

          <form onSubmit={submit} className="space-y-3">
            <Textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Example: Give me a complete, safe guide to install a single switch board for a room."
              className="min-h-24"
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting || !query.trim()}>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <SendHorizontal className="h-4 w-4 mr-2" />
                )}
                Generate Guide
              </Button>
            </div>
          </form>
        </div>
      </Card>

      <Card className="p-5 space-y-4 min-h-[420px]">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`rounded-xl p-4 ${
              message.role === "user" ? "bg-primary text-primary-foreground ml-10" : "bg-muted mr-10"
            }`}
          >
            <div className="flex items-center gap-2 text-xs opacity-80 mb-2">
              {message.role === "assistant" ? <Sparkles className="h-3.5 w-3.5" /> : null}
              {message.role === "assistant" ? "Skill Buddy AI" : "You"}
            </div>
            {message.role === "assistant" ? (
              renderAssistantContent(message.content)
            ) : (
              <p className="whitespace-pre-wrap text-sm font-sans leading-relaxed">{message.content}</p>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
};

export default AIHelperPage;
