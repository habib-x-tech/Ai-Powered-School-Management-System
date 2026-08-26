"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle, StatCard } from "@/components/kam/primitives";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { CalendarCheck, Users, AlertTriangle, Download } from "lucide-react";
import type { ClassView } from "@/types";

export function AdminAttendance() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [classId, setClassId] = useState("");
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));

  const url = `/api/attendance?report=class${classId ? `&classId=${classId}` : ""}&from=${from}&to=${to}`;
  const { data, loading, error } = useApi<{
    from: string;
    to: string;
    items: { id: string; rollNumber: string; name: string; section: string | null; className?: string; total: number; present: number; absent: number; percentage: number }[];
  }>(url);

  const exportCsv = () => {
    if (!data?.items?.length) return;
    const csv = ["Roll,Name,Class,Section,Total,Present,Absent,Percentage", ...data.items.map(it => `${it.rollNumber},${it.name},${it.className ?? ""},${it.section ?? ""},${it.total},${it.present},${it.absent},${it.percentage}%`)].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `attendance-${classId || "all"}-${from}.csv`;
    a.click();
  };

  const lowAttendance = data?.items.filter(s => s.percentage < 75 && s.total > 0) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance Reports" subtitle="Class-wise attendance with low-attendance alerts." />

      <GlassCard className="bg-emerald-50/30 dark:bg-emerald-500/5">
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">Class</label>
            <Select value={classId || "all"} onValueChange={(v) => setClassId(v === "all" ? "" : v)}>
              <SelectTrigger className="mt-1 glass-input h-9"><SelectValue placeholder="All classes" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm h-9" />
          </div>
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm h-9" />
          </div>
        </div>
        {data && data.items.length > 0 && (
          <Button onClick={exportCsv} variant="outline" size="sm" className="mt-3"><Download className="h-3.5 w-3.5 mr-2" /> Export CSV</Button>
        )}
      </GlassCard>

      {lowAttendance.length > 0 && (
        <GlassCard className="border-amber-500/30">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-amber-600 dark:text-amber-400">Low Attendance Alert — {lowAttendance.length} students below 75%</h3>
              <p className="text-xs text-muted-foreground mt-1">These students may need attention. Consider contacting guardians.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {lowAttendance.slice(0, 8).map(s => (
                  <span key={s.id} className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-2 py-1 text-xs">
                    {s.name} {s.className ? `(Class ${s.className})` : ""} — {s.percentage}%
                  </span>
                ))}
                {lowAttendance.length > 8 && <span className="text-xs text-muted-foreground px-2 py-1">+ {lowAttendance.length - 8} more</span>}
              </div>
            </div>
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Students" value={data?.items.length ?? 0} icon={<Users className="h-4 w-4" />} accent="info" />
        <StatCard label="Avg Attendance" value={data && data.items.length > 0 ? `${Math.round(data.items.reduce((s, x) => s + (x.percentage || 0), 0) / data.items.length)}%` : "—"} icon={<CalendarCheck className="h-4 w-4" />} accent="success" />
        <StatCard label="Below Threshold" value={lowAttendance.length} icon={<AlertTriangle className="h-4 w-4" />} accent={lowAttendance.length > 0 ? "danger" : "success"} />
      </div>

      <GlassCard>
        <SectionTitle title="Attendance Records" />
        {loading ? <LoadingState label="Loading…" rows={4} /> :
         error ? <EmptyState title="Failed to load" description={error} /> :
         !data || data.items.length === 0 ? <EmptyState title="No records" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border/60">
                <th className="py-2.5 px-2">Roll</th><th className="px-2">Name</th><th className="px-2">Class</th><th className="px-2">Section</th><th className="px-2 text-right">Present/Total</th><th className="px-2">Progress</th><th className="px-2 text-right">%</th>
              </tr></thead>
              <tbody>
                {data.items.map((it, i) => (
                  <tr key={it.id} className={`border-b border-border/30 hover:bg-indigo-500/8 dark:hover:bg-indigo-500/10 transition-colors ${i % 2 === 1 ? "bg-muted/30 dark:bg-white/3" : ""}`}>
                    <td className="py-2.5 px-2 font-mono text-xs">{it.rollNumber}</td>
                    <td className="px-2 font-medium">{it.name}</td>
                    <td className="px-2 text-xs">{it.className ? `Class ${it.className}` : "—"}</td>
                    <td className="px-2 text-xs">{it.section ?? "—"}</td>
                    <td className="px-2 text-right text-xs tabular-nums">{it.present}/{it.total}</td>
                    <td className="px-2 w-32"><div className="h-1.5 bg-muted rounded-full overflow-hidden"><div className={`h-full ${it.percentage >= 75 ? "bg-emerald-500" : it.percentage >= 50 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${it.percentage}%` }} /></div></td>
                    <td className={`px-2 text-right font-bold tabular-nums ${it.percentage >= 75 ? "text-emerald-500" : it.percentage >= 50 ? "text-amber-500" : "text-rose-500"}`}>{it.percentage}%</td>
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

