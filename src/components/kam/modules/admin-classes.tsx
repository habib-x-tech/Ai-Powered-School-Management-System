"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatCard } from "@/components/kam/primitives";
import { BookOpen, Users, GraduationCap } from "lucide-react";

export function AdminClasses() {
  const { data, loading, error } = useApi<{ items: { id: string; name: string; numeric: number; sections: { id: string; name: string }[]; studentCount: number; classTeacherName: string | null }[] }>("/api/classes");

  if (loading) return <LoadingState label="Loading classes…" rows={3} />;
  if (error || !data) return <EmptyState title="Failed to load" description={error || undefined} />;

  const totalStudents = data.items.reduce((s, c) => s + c.studentCount, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Classes & Sections" subtitle="School-wide class structure and enrollment overview." />

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total Classes" value={data.items.length} icon={<BookOpen className="h-4 w-4" />} />
        <StatCard label="Total Sections" value={data.items.reduce((s, c) => s + c.sections.length, 0)} icon={<BookOpen className="h-4 w-4" />} accent="info" />
        <StatCard label="Total Students" value={totalStudents} icon={<Users className="h-4 w-4" />} accent="success" />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.items.map(c => (
          <GlassCard key={c.id}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-2xl font-bold">Class {c.name}</p>
                <p className="text-xs text-muted-foreground">Numeric level {c.numeric}</p>
              </div>
              <div className="rounded-xl bg-primary/15 text-primary px-3 py-1.5">
                <p className="text-xl font-bold">{c.studentCount}</p>
                <p className="text-[10px] text-center">students</p>
              </div>
            </div>
            <div className="mt-3">
              <p className="text-[10px] text-muted-foreground uppercase">Sections</p>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {c.sections.map(s => (
                  <span key={s.id} className="rounded-lg glass-soft px-2 py-1 text-xs">{s.name}</span>
                ))}
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
              <GraduationCap className="h-3 w-3" /> Class Teacher: <span className="font-medium text-foreground">{c.classTeacherName ?? "Not assigned"}</span>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}
