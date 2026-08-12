"use client";
import { useApi, apiPatch } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, ProgressBar, StatusBadge, SectionTitle, StatCard } from "@/components/kam/primitives";
import { CheckCircle2, Clock, Circle, BookOpen, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

interface SyllabusItem {
  id: string; subjectName: string; className: string; teacherName: string | null;
  title: string; description: string | null; progress: number;
  totalChapters: number; completedChapters: number; inProgressChapters: number;
  chapters: { id: string; title: string; description: string | null; status: string; plannedDate: string | null; completedDate: string | null }[];
}

export function TeacherSyllabus() {
  const { data, loading, error, refetch } = useApi<{ items: SyllabusItem[] }>("/api/syllabus");
  const [updating, setUpdating] = useState<string | null>(null);

  const updateChapter = async (chapterId: string, status: string) => {
    setUpdating(chapterId);
    try {
      await apiPatch("/api/syllabus", { chapterId, status, completedDate: status === "completed" ? new Date().toISOString() : undefined });
      toast.success(`Chapter marked as ${status}.`);
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  if (loading) return <LoadingState label="Loading syllabus…" />;
  if (error || !data) return <EmptyState title="Unable to load syllabus" description={error || undefined} />;

  const overall = data.items.length === 0 ? 0 : Math.round(data.items.reduce((s, x) => s + x.progress, 0) / data.items.length);

  return (
    <div className="space-y-6">
      <PageHeader title="Syllabus" subtitle="Track and update chapter-level progress for your subjects." />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="Overall Progress" value={`${overall}%`} icon={<BookOpen className="h-4 w-4" />} accent={overall >= 75 ? "success" : "warning"} />
        <StatCard label="Subjects" value={data.items.length} icon={<BookOpen className="h-4 w-4" />} />
        <StatCard label="Chapters Done" value={data.items.reduce((s, x) => s + x.completedChapters, 0)} icon={<CheckCircle2 className="h-4 w-4" />} accent="success" />
      </div>

      {data.items.length === 0 ? (
        <GlassCard><EmptyState title="No syllabus assigned" description="Contact admin to assign subjects to you." /></GlassCard>
      ) : data.items.map(s => (
        <GlassCard key={s.id}>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="font-semibold">{s.subjectName} • Class {s.className}</h3>
              <p className="text-xs text-muted-foreground">{s.title}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-bold">{s.progress}%</p>
              <p className="text-[10px] text-muted-foreground">{s.completedChapters}/{s.totalChapters} chapters</p>
            </div>
          </div>
          <ProgressBar value={s.progress} className="mb-4" />
          <SectionTitle title="Chapters" />
          <div className="space-y-2">
            {s.chapters.map(c => (
              <div key={c.id} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                {c.status === "completed" ? <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" /> :
                 c.status === "in-progress" ? <Clock className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" /> :
                 <Circle className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{c.title}</p>
                  {c.description && <p className="text-[11px] text-muted-foreground mt-0.5">{c.description}</p>}
                  {c.plannedDate && <p className="text-[10px] text-muted-foreground mt-0.5">Planned: {new Date(c.plannedDate).toLocaleDateString()}</p>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {updating === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : (
                    <select
                      value={c.status}
                      onChange={(e) => updateChapter(c.id, e.target.value)}
                      className="text-[11px] glass-input rounded-lg px-2 py-1 border-border/40 bg-transparent"
                    >
                      <option value="not-started">Not Started</option>
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  )}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      ))}
    </div>
  );
}
