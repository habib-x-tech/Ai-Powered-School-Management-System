"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle } from "@/components/kam/primitives";
import { BookOpen } from "lucide-react";

export function AdminSubjects() {
  const { data, loading, error } = useApi<{ items: { id: string; name: string; code: string; description: string | null }[] }>("/api/subjects");

  if (loading) return <LoadingState label="Loading subjects…" />;
  if (error || !data) return <EmptyState title="Failed to load" description={error || undefined} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Subjects" subtitle="Subjects taught across all classes." />
      <GlassCard>
        <SectionTitle title={`${data.items.length} Subjects`} />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.items.map(s => (
            <div key={s.id} className="glass-soft rounded-xl p-4 hover-lift">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-primary/15 text-primary p-2 shrink-0"><BookOpen className="h-5 w-5" /></div>
                <div className="min-w-0">
                  <p className="font-medium">{s.name}</p>
                  <p className="text-[11px] text-muted-foreground font-mono">{s.code}</p>
                  {s.description && <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{s.description}</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
