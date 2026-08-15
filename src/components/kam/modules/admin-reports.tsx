"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatCard } from "@/components/kam/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { BarChart3, Download, Award, Users, CalendarCheck } from "lucide-react";
import type { ClassView } from "@/types";

export function AdminReports() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [type, setType] = useState<"attendance" | "performance" | "syllabus" | "ranking" | "quiz-analytics">("attendance");
  const [classId, setClassId] = useState("");

  const url = `/api/reports?type=${type}${classId ? `&classId=${classId}` : ""}`;
  const { data, loading, error } = useApi<{ items: Record<string, unknown>[] }>(url);

  const exportCsv = () => {
    if (!data?.items?.length) return;
    const keys = Object.keys(data.items[0]);
    const csv = [keys.join(","), ...data.items.map(it => keys.map(k => `"${String(it[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `report-${type}-${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics" subtitle="School-wide insights with CSV export." />

      <GlassCard className="bg-sky-50/30 dark:bg-sky-500/5">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground">Report Type</label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="attendance">Attendance</SelectItem>
                <SelectItem value="performance">Performance</SelectItem>
                <SelectItem value="syllabus">Syllabus Progress</SelectItem>
                <SelectItem value="ranking">Ranking</SelectItem>
                <SelectItem value="quiz-analytics">Quiz Analytics</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Class</label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All classes" /></SelectTrigger>
              <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        {data && data.items.length > 0 && (
          <Button onClick={exportCsv} variant="outline" size="sm" className="mt-3"><Download className="h-3.5 w-3.5 mr-2" /> Export CSV</Button>
        )}
      </GlassCard>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Type" value={type.replace("-", " ")} icon={<BarChart3 className="h-4 w-4" />} />
        <StatCard label="Records" value={data?.items?.length ?? 0} icon={<Users className="h-4 w-4" />} accent="info" />
        <StatCard label="Status" value="Ready" icon={<CalendarCheck className="h-4 w-4" />} accent="success" />
        <StatCard label="Export" value="CSV" icon={<Award className="h-4 w-4" />} />
      </div>

      <GlassCard>
        <SectionTitle title="Results" />
        {loading ? <LoadingState label="Loading…" rows={4} /> :
         error ? <EmptyState title="Failed to load" description={error} /> :
         !data || data.items.length === 0 ? <EmptyState title="No data" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border/60">
                {Object.keys(data.items[0]).slice(0, 6).map(k => <th key={k} className="py-2.5 px-2 capitalize">{k.replace(/([A-Z])/g, " $1")}</th>)}
              </tr></thead>
              <tbody>
                {data.items.slice(0, 50).map((it, i) => (
                  <tr key={i} className={`border-b border-border/30 hover:bg-indigo-500/8 dark:hover:bg-indigo-500/10 transition-colors ${i % 2 === 1 ? "bg-muted/30 dark:bg-white/3" : ""}`}>
                    {Object.keys(data.items[0]).slice(0, 6).map(k => (
                      <td key={k} className="py-2.5 px-2 text-xs">{String(it[k] ?? "—")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
         )}
      </GlassCard>
    </div>
  );
}
