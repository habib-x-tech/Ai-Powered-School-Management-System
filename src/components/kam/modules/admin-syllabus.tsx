"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, ProgressBar, SectionTitle, StatCard } from "@/components/kam/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BookOpen, CheckCircle2, Clock, BookMarked } from "lucide-react";
import { useState } from "react";
import type { ClassView } from "@/types";

export function AdminSyllabus() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [classId, setClassId] = useState("");
  const { data, loading, error } = useApi<{ items: { id: string; subjectName: string; className: string; teacherName: string | null; totalChapters: number; completedChapters: number; progress: number }[] }>(`/api/syllabus${classId ? `?classId=${classId}` : ""}`);

  const overall = data && data.items.length > 0 ? Math.round(data.items.reduce((s, x) => s + x.progress, 0) / data.items.length) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Syllabus Progress" subtitle="School-wide syllabus completion tracking." />

      <GlassCard>
        <div>
          <label className="text-xs text-muted-foreground">Class Filter</label>
          <Select value={classId} onValueChange={setClassId}>
            <SelectTrigger className="mt-1 glass-input w-full sm:w-72"><SelectValue placeholder="All classes" /></SelectTrigger>
            <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </GlassCard>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Subjects" value={data?.items.length ?? 0} icon={<BookOpen className="h-4 w-4" />} />
        <StatCard label="Overall Progress" value={`${overall}%`} icon={<CheckCircle2 className="h-4 w-4" />} accent={overall >= 75 ? "success" : "warning"} />
        <StatCard label="In Progress" value={data?.items.reduce((s, x) => s + (x.completedChapters < x.totalChapters ? 1 : 0), 0) ?? 0} icon={<Clock className="h-4 w-4" />} accent="warning" />
      </div>

      <GlassCard>
        <SectionTitle title="Subject Progress" />
        {loading ? <LoadingState label="Loading…" rows={4} /> :
         error ? <EmptyState title="Failed to load" description={error} /> :
         !data || data.items.length === 0 ? <EmptyState title="No syllabus data" /> : (
          <div className="space-y-3">
            {data.items.map(s => (
              <div key={s.id} className="glass-soft rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{s.subjectName} • Class {s.className}</p>
                    <p className="text-[11px] text-muted-foreground">{s.teacherName ?? "—"} • {s.completedChapters}/{s.totalChapters} chapters</p>
                  </div>
                  <span className="text-sm font-bold shrink-0">{s.progress}%</span>
                </div>
                <ProgressBar value={s.progress} />
              </div>
            ))}
          </div>
         )}
      </GlassCard>
    </div>
  );
}
