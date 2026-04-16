import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getHistory } from "@/lib/api";
import { GuideHistoryRecord } from "@/types/app";
import { Card } from "@/components/ui/card";

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

const History = () => {
  const { user } = useAuth();
  const [history, setHistory] = useState<GuideHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    getHistory(user.id)
      .then(setHistory)
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [user]);

  const completionRate = useMemo(() => {
    if (!history.length) return 0;
    const full = history.filter((h) => h.completed_steps >= h.total_steps).length;
    return Math.round((full / history.length) * 100);
  }, [history]);

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-semibold font-['Space_Grotesk']">Session History</h1>
        <p className="text-muted-foreground">Track completed guides and progress consistency.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Sessions</p>
          <p className="text-2xl font-semibold mt-1">{history.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Completion Rate</p>
          <p className="text-2xl font-semibold mt-1">{completionRate}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted-foreground">Total Practice Time</p>
          <p className="text-2xl font-semibold mt-1">
            {Math.floor(history.reduce((sum, record) => sum + record.duration_seconds, 0) / 60)} min
          </p>
        </Card>
      </div>

      <Card className="p-4">
        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : history.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">No sessions saved yet.</p>
        ) : (
          <div className="space-y-3">
            {history.map((record) => (
              <div key={record.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-semibold">{record.workflow_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {record.completed_steps}/{record.total_steps} steps completed
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock3 className="h-4 w-4" />
                      {formatDuration(record.duration_seconds)}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-4 w-4" />
                      {new Date(record.completed_at).toLocaleString()}
                    </span>
                    {record.completed_steps >= record.total_steps ? (
                      <span className="flex items-center gap-1 text-primary">
                        <CheckCircle2 className="h-4 w-4" />
                        Completed
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default History;
