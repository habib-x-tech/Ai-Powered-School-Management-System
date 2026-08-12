"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, ProgressBar, StatCard, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { BookMarked, CheckCircle2, Clock, Circle, BookOpen } from "lucide-react";

interface SyllabusItem {
  id: string; subjectName: string; className: string; teacherName: string | null;
  title: string; description: string | null; progress: number;
  totalChapters: number; completedChapters: number; inProgressChapters: number;
  chapters: { id: string; title: string; description: string | null; status: string; plannedDate: string | null; completedDate: string | null }[];
}

export function StudentSyllabus() {
  const { data, loading, error } = useApi<{ items: SyllabusItem[] }>("/api/syllabus");

  if (loading) return <LoadingState label="Loading syllabus…" />;
  if (error || !data) return <EmptyState title="Unable to load syllabus" description={error || undefined} />;

  const overall = data.items.length === 0 ? 0 : Math.round(data.items.reduce((s, x) => s + x.progress, 0) / data.items.length);
  const totalChapters = data.items.reduce((s, x) => s + x.totalChapters, 0);
  const completedChapters = data.items.reduce((s, x) => s + x.completedChapters, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Syllabus" subtitle="Track chapter-wise progress for each subject." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Overall Progress" value={`${overall}%`} icon={<BookOpen className="h-4 w-4" />} accent={overall >= 75 ? "success" : "warning"} />
        <StatCard label="Chapters Done" value={`${completedChapters}/${totalChapters}`} icon={<CheckCircle2 className="h-4 w-4" />} accent="success" />
        <StatCard label="In Progress" value={data.items.reduce((s, x) => s + x.inProgressChapters, 0)} icon={<Clock className="h-4 w-4" />} accent="warning" />
        <StatCard label="Subjects" value={data.items.length} icon={<BookMarked className="h-4 w-4" />} accent="info" />
      </div>

      <div className="space-y-4">
        {data.items.length === 0 ? (
          <GlassCard><EmptyState title="No syllabus" description="Syllabus will appear here once your teachers publish it." /></GlassCard>
        ) : (
          data.items.map(s => (
            <GlassCard key={s.id}>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <h3 className="font-semibold">{s.subjectName}</h3>
                  <p className="text-xs text-muted-foreground">Class {s.className} • {s.teacherName ?? "—"}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-2xl font-bold">{s.progress}%</p>
                  <p className="text-[10px] text-muted-foreground">{s.completedChapters}/{s.totalChapters} chapters</p>
                </div>
              </div>
              <ProgressBar value={s.progress} className="mb-4" />
              <div className="space-y-2 max-h-72 overflow-y-auto pr-2">
                {s.chapters.map(c => (
                  <div key={c.id} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                    {c.status === "completed" ? <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" /> :
                     c.status === "in-progress" ? <Clock className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" /> :
                     <Circle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{c.title}</p>
                      {c.description && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{c.description}</p>}
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {c.plannedDate && `Planned: ${new Date(c.plannedDate).toLocaleDateString()}`}
                        {c.completedDate && ` • Completed: ${new Date(c.completedDate).toLocaleDateString()}`}
                      </p>
                    </div>
                    <StatusBadge status={c.status === "not-started" ? "pending" : c.status === "in-progress" ? "in-review" : "completed"} />
                  </div>
                ))}
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </div>
  );
}
