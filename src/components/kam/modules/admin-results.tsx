"use client";
import { useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle, StatCard } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Loader2, Award, Users, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import type { ExamView } from "@/types";

export function AdminResults() {
  const { data: examData, loading } = useApi<{ items: ExamView[] }>("/api/exams");
  const [examId, setExamId] = useState("");
  const { data: resultsData, refetch } = useApi<{ items: { id: string; studentName: string; rollNumber: string; totalMarks: number; maxMarks: number; percentage: number; grade: string; rank: number | null; status: string }[] }>(examId ? `/api/results?examId=${examId}` : null);

  const [publishing, setPublishing] = useState(false);
  const exam = examData?.items.find(e => e.id === examId);

  const togglePublish = async (published: boolean) => {
    if (!examId) return;
    setPublishing(true);
    try {
      await apiPost("/api/results/publish", { examId, published });
      toast.success(published ? "Results published — students notified." : "Results unpublished.");
      refetch();
    } catch (e) { toast.error((e as Error).message); }
    finally { setPublishing(false); }
  };

  if (loading) return <LoadingState label="Loading exams…" />;

  return (
    <div className="space-y-6">
      <PageHeader title="Results" subtitle="Publish or unpublish exam results across the school." />

      <GlassCard className="bg-violet-50/30 dark:bg-violet-500/5">
        <div className="grid sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">Exam</label>
            <Select value={examId} onValueChange={setExamId}>
              <SelectTrigger className="mt-1 glass-input h-9"><SelectValue placeholder="Select exam" /></SelectTrigger>
              <SelectContent>{examData?.items.map(e => <SelectItem key={e.id} value={e.id}>{e.name} (Class {e.className})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {exam && (
            <Button onClick={() => togglePublish(!exam?.published)} disabled={publishing} className={exam.published ? "bg-rose-600 hover:bg-rose-700" : ""}>
              {publishing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              {exam?.published ? "Unpublish Results" : "Publish Results"}
            </Button>
          )}
        </div>
      </GlassCard>

      {examId && resultsData && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="Total Students" value={resultsData.items.length} icon={<Users className="h-4 w-4" />} />
            <StatCard label="Passed" value={resultsData.items.filter(r => r.status === "pass").length} icon={<CheckCircle2 className="h-4 w-4" />} accent="success" />
            <StatCard label="Failed" value={resultsData.items.filter(r => r.status === "fail").length} icon={<XCircle className="h-4 w-4" />} accent="danger" />
            <StatCard label="Avg Score" value={`${resultsData.items.length ? Math.round(resultsData.items.reduce((s, r) => s + r.percentage, 0) / resultsData.items.length) : 0}%`} icon={<Award className="h-4 w-4" />} />
          </div>

          <GlassCard>
            <SectionTitle title="Student Results" action={<StatusBadge status={exam?.published ? "published" : "draft"} />} />
            {resultsData.items.length === 0 ? <EmptyState title="No results recorded" /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border/60">
                    <th className="py-2.5 px-2">Rank</th><th className="px-2">Roll</th><th className="px-2">Name</th><th className="px-2 text-right">Marks</th><th className="px-2 text-right">%</th><th className="px-2">Grade</th><th className="px-2">Status</th>
                  </tr></thead>
                  <tbody>
                    {resultsData.items.map((r, i) => (
                      <tr key={r.id} className={`border-b border-border/30 hover:bg-indigo-500/8 dark:hover:bg-indigo-500/10 transition-colors ${i % 2 === 1 ? "bg-muted/30 dark:bg-white/3" : ""}`}>
                        <td className="py-2.5 px-2 font-mono">#{r.rank ?? "—"}</td>
                        <td className="px-2 font-mono text-xs">{r.rollNumber}</td>
                        <td className="px-2 font-medium">{r.studentName}</td>
                        <td className="px-2 text-right tabular-nums">{r.totalMarks}/{r.maxMarks}</td>
                        <td className="px-2 text-right font-bold tabular-nums">{r.percentage}%</td>
                        <td className="px-2">{r.grade}</td>
                        <td className="px-2"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </>
      )}

      {!examId && (
        <GlassCard className="bg-violet-50/20 dark:bg-violet-500/3">
          <EmptyState
            icon={<Award className="h-6 w-6" />}
            title="Select an exam to view results"
            description="Choose an exam from the dropdown above to see student scores, grades, and rankings."
          />
        </GlassCard>
      )}
    </div>
  );
}
