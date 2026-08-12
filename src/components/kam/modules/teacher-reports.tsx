"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatCard, ProgressBar, SectionTitle } from "@/components/kam/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { BarChart3, TrendingUp, Download, Award, Users, CalendarCheck } from "lucide-react";
import type { ClassView } from "@/types";

export function TeacherReports() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [classId, setClassId] = useState("");
  const [type, setType] = useState<"attendance" | "performance" | "syllabus" | "ranking">("attendance");

  const url = `/api/reports?type=${type}${classId ? `&classId=${classId}` : ""}`;
  const { data, loading, error } = useApi<{ type: string; from?: string; to?: string; items: Record<string, unknown>[] }>(url);

  const exportCsv = () => {
    if (!data?.items?.length) return;
    const keys = Object.keys(data.items[0]);
    const csv = [keys.join(","), ...data.items.map(it => keys.map(k => `"${String(it[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `report-${type}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Attendance, performance, syllabus, and ranking analytics." />

      <GlassCard>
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
        {data && data.items?.length > 0 && (
          <Button onClick={exportCsv} variant="outline" size="sm" className="mt-3">
            <Download className="h-3.5 w-3.5 mr-2" /> Export CSV
          </Button>
        )}
      </GlassCard>

      {loading ? <LoadingState label="Loading report…" rows={4} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? (
        <GlassCard><EmptyState title="No data" /></GlassCard>
       ) : (
        <GlassCard>
          <SectionTitle title={`${data.items.length} records`} action={<BarChart3 className="h-4 w-4 text-muted-foreground" />} />
          {type === "attendance" && (
            <div className="space-y-2">
              {data.items.map((it, i) => {
                const pct = Number(it.percentage ?? 0);
                return (
                  <div key={i} className="flex items-center gap-3 glass-soft rounded-xl p-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{String(it.name ?? "")}</p>
                      <p className="text-[11px] text-muted-foreground">Roll {String(it.rollNumber ?? "")} • {String(it.present ?? 0)}/{String(it.total ?? 0)} days</p>
                    </div>
                    <div className="w-24 hidden sm:block"><ProgressBar value={pct} /></div>
                    <span className={`text-sm font-bold w-12 text-right ${pct >= 75 ? "text-emerald-500" : pct >= 50 ? "text-amber-500" : "text-rose-500"}`}>{pct}%</span>
                  </div>
                );
              })}
            </div>
          )}
          {type === "performance" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground border-b border-border/40">
                  <th className="py-2">Student</th><th>Exam</th><th className="text-right">Marks</th><th className="text-right">%</th><th>Grade</th><th>Rank</th>
                </tr></thead>
                <tbody>
                  {data.items.map((it, i) => (
                    <tr key={i} className="border-b border-border/20">
                      <td className="py-2">{String(it.studentName ?? "")}</td>
                      <td className="text-xs">{String(it.examName ?? "")}</td>
                      <td className="text-right">{String(it.totalMarks ?? "")}/{String(it.maxMarks ?? "")}</td>
                      <td className="text-right font-bold">{String(it.percentage ?? "")}%</td>
                      <td>{String(it.grade ?? "")}</td>
                      <td>{it.rank ? `#${it.rank}` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {type === "syllabus" && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.items.map((it, i) => (
                <div key={i} className="glass-soft rounded-xl p-3">
                  <p className="text-sm font-medium">{String(it.subjectName ?? "")}</p>
                  <p className="text-[11px] text-muted-foreground">Class {String(it.className ?? "")} • {String(it.completedChapters ?? 0)}/{String(it.totalChapters ?? 0)} chapters</p>
                  <ProgressBar value={Number(it.progress ?? 0)} className="mt-2" />
                </div>
              ))}
            </div>
          )}
          {type === "ranking" && (
            <div className="space-y-2">
              {data.items.map((it, i) => (
                <div key={i} className="flex items-center gap-3 glass-soft rounded-xl p-3">
                  <div className={`rounded-lg w-8 h-8 flex items-center justify-center font-bold ${Number(it.rank) === 1 ? "bg-amber-500/20 text-amber-500" : Number(it.rank) === 2 ? "bg-zinc-400/20 text-zinc-400" : Number(it.rank) === 3 ? "bg-orange-500/20 text-orange-500" : "bg-muted/40 text-muted-foreground"}`}>
                    {String(it.rank ?? "")}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{String(it.studentName ?? "")}</p>
                    <p className="text-[11px] text-muted-foreground">{String(it.examName ?? "")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{String(it.percentage ?? "")}%</p>
                    <p className="text-[10px] text-muted-foreground">{String(it.totalMarks ?? "")}/{String(it.maxMarks ?? "")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Report Type" value={type} icon={<BarChart3 className="h-4 w-4" />} />
        <StatCard label="Records" value={data?.items?.length ?? 0} icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard label="Status" value="Ready" icon={<Award className="h-4 w-4" />} accent="success" />
        <StatCard label="Export" value="CSV" icon={<Download className="h-4 w-4" />} />
      </div>

      <div className="hidden">
        <Users /><CalendarCheck />
      </div>
    </div>
  );
}
