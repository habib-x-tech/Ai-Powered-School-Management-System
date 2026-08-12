"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatCard } from "@/components/kam/primitives";
import { BarChart3, TrendingUp, Award } from "lucide-react";

interface QuizAnalytics {
  id: string; title: string; subjectName: string | null; className: string | null;
  attempts: number; avg: number; highest: number; lowest: number;
  questionPerformance: { questionText: string; correctCount: number; totalAnswers: number; accuracy: number }[];
}

export function TeacherQuestionBank() {
  // Reuse reports endpoint for quiz analytics
  const { data, loading, error } = useApi<{ items: QuizAnalytics[] }>("/api/reports?type=quiz-analytics");

  if (loading) return <LoadingState label="Loading analytics…" rows={3} />;
  if (error || !data) return <EmptyState title="Unable to load" description={error || undefined} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Quiz Analytics" subtitle="Per-quiz performance and question-wise accuracy breakdown." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Quizzes" value={data.items.length} icon={<BarChart3 className="h-4 w-4" />} />
        <StatCard label="Total Attempts" value={data.items.reduce((s, q) => s + q.attempts, 0)} icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard label="Avg Score" value={`${Math.round(data.items.reduce((s, q) => s + q.avg, 0) / Math.max(1, data.items.length))}%`} icon={<Award className="h-4 w-4" />} />
        <StatCard label="Best Score" value={`${Math.max(0, ...data.items.map(q => q.highest))}%`} icon={<Award className="h-4 w-4" />} accent="success" />
      </div>

      {data.items.length === 0 ? (
        <GlassCard><EmptyState title="No quiz data yet" description="Create and publish quizzes to see analytics." /></GlassCard>
      ) : (
        data.items.map(q => (
          <GlassCard key={q.id}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div>
                <h3 className="font-semibold">{q.title}</h3>
                <p className="text-xs text-muted-foreground">{q.subjectName ?? "General"} • Class {q.className ?? "—"} • {q.attempts} attempts</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="glass-soft rounded-lg px-3 py-1.5">
                  <p className="text-sm font-bold">{q.avg}%</p>
                  <p className="text-[10px] text-muted-foreground">Avg</p>
                </div>
                <div className="glass-soft rounded-lg px-3 py-1.5">
                  <p className="text-sm font-bold text-emerald-500">{q.highest}%</p>
                  <p className="text-[10px] text-muted-foreground">High</p>
                </div>
                <div className="glass-soft rounded-lg px-3 py-1.5">
                  <p className="text-sm font-bold text-rose-500">{q.lowest}%</p>
                  <p className="text-[10px] text-muted-foreground">Low</p>
                </div>
              </div>
            </div>
            <SectionTitle title="Question-wise Accuracy" />
            <div className="space-y-2">
              {q.questionPerformance.map((qp, i) => (
                <div key={i} className="glass-soft rounded-lg p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium">Q{i + 1}. {qp.questionText}{qp.questionText.length > 80 ? "…" : ""}</p>
                    <span className={`text-xs font-bold shrink-0 ${qp.accuracy >= 75 ? "text-emerald-500" : qp.accuracy >= 50 ? "text-amber-500" : "text-rose-500"}`}>{qp.accuracy}%</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full ${qp.accuracy >= 75 ? "bg-emerald-500" : qp.accuracy >= 50 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${qp.accuracy}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground">{qp.correctCount}/{qp.totalAnswers}</span>
                  </div>
                </div>
              ))}
            </div>
          </GlassCard>
        ))
      )}
    </div>
  );
}
