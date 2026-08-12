"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatCard, ProgressBar, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { GraduationCap, TrendingUp, Award } from "lucide-react";

interface MarkItem { id: string; examName: string; examType: string; subjectName: string; marks: number; maxMarks: number; grade: string; remarks: string | null }

export function StudentAcademics() {
  const { data, loading, error } = useApi<{ items: MarkItem[] }>("/api/marks");

  if (loading) return <LoadingState label="Loading academics…" />;
  if (error || !data) return <EmptyState title="Unable to load academics" description={error || undefined} />;

  const items = data.items;
  const avgPct = items.length ? Math.round(items.reduce((s, m) => s + (m.marks / m.maxMarks) * 100, 0) / items.length) : 0;
  const best = items.reduce<typeof items[0] | null>((b, m) => !b || (m.marks / m.maxMarks) > (b.marks / b.maxMarks) ? m : b, null);

  // Group by exam
  const byExam = new Map<string, MarkItem[]>();
  for (const m of items) {
    const arr = byExam.get(m.examName) ?? [];
    arr.push(m);
    byExam.set(m.examName, arr);
  }

  // Group by subject
  const bySubject = new Map<string, { total: number; max: number }>();
  for (const m of items) {
    const e = bySubject.get(m.subjectName) ?? { total: 0, max: 0 };
    e.total += m.marks; e.max += m.maxMarks;
    bySubject.set(m.subjectName, e);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Academics" subtitle="Your subject-wise and exam-wise academic performance." />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="Average Score" value={`${avgPct}%`} icon={<TrendingUp className="h-4 w-4" />} accent={avgPct >= 75 ? "success" : "warning"} />
        <StatCard label="Exams Attempted" value={byExam.size} icon={<Award className="h-4 w-4" />} accent="info" />
        <StatCard label="Best Subject" value={best?.subjectName ?? "—"} icon={<GraduationCap className="h-4 w-4" />} accent="default" change={best ? `${Math.round((best.marks / best.maxMarks) * 100)}%` : undefined} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <GlassCard>
          <SectionTitle title="Subject-wise Performance" />
          {bySubject.size === 0 ? (
            <EmptyState title="No marks recorded yet" />
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {Array.from(bySubject.entries()).map(([subject, e]) => {
                const pct = Math.round((e.total / e.max) * 100);
                return (
                  <div key={subject}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium">{subject}</span>
                      <span className="text-muted-foreground">{e.total}/{e.max} • {pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Exam History" />
          {byExam.size === 0 ? (
            <EmptyState title="No exam history" />
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {Array.from(byExam.entries()).map(([examName, marks]) => {
                const total = marks.reduce((s, m) => s + m.marks, 0);
                const max = marks.reduce((s, m) => s + m.maxMarks, 0);
                const pct = max ? Math.round((total / max) * 100) : 0;
                return (
                  <div key={examName} className="glass-soft rounded-xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium">{examName}</p>
                        <p className="text-[11px] text-muted-foreground capitalize">{marks[0].examType.replace("-", " ")}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{pct}%</p>
                        <p className="text-[10px] text-muted-foreground">{total}/{max}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                      {marks.map(m => (
                        <div key={m.id} className="text-[11px] glass rounded-lg p-1.5">
                          <p className="font-medium truncate">{m.subjectName}</p>
                          <p className="text-muted-foreground">{m.marks}/{m.maxMarks}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
