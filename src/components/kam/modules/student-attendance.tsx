"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatCard, ProgressBar, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { CalendarCheck, CheckCircle2, XCircle, Clock, TrendingUp } from "lucide-react";

interface AttendanceData {
  total: number; present: number; absent: number; late: number; percentage: number;
  subjectWise: { subjectName: string; present: number; total: number; percentage: number }[];
  records: { id: string; date: string; status: string; method: string; confidence: number | null; subjectId: string | null }[];
}

export function StudentAttendance() {
  const [range, setRange] = useState<"month" | "week" | "all">("month");
  const { data, loading, error } = useApi<AttendanceData>(`/api/attendance?range=${range}`);

  if (loading) return <LoadingState label="Loading attendance…" />;
  if (error || !data) return <EmptyState title="Unable to load attendance" description={error || undefined} />;

  // Build a calendar grid for current month
  const now = new Date();
  const year = now.getFullYear(); const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Monday-first
  const daysInMonth = lastDay.getDate();
  const calendar: (null | { day: number; status?: string })[] = [];
  for (let i = 0; i < startWeekday; i++) calendar.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const rec = data.records.find(r => new Date(r.date).toDateString() === date.toDateString());
    calendar.push({ day: d, status: rec?.status });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        subtitle="Subject-wise, monthly, and calendar view of your attendance."
        action={
          <div className="flex gap-1 glass-soft rounded-xl p-1">
            {(["week", "month", "all"] as const).map(r => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize ${range === r ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >{r}</button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Attendance" value={`${data.percentage}%`} icon={<CalendarCheck className="h-4 w-4" />} accent={data.percentage >= 75 ? "success" : "danger"} />
        <StatCard label="Present" value={data.present} icon={<CheckCircle2 className="h-4 w-4" />} accent="success" />
        <StatCard label="Absent" value={data.absent} icon={<XCircle className="h-4 w-4" />} accent="danger" />
        <StatCard label="Late" value={data.late} icon={<Clock className="h-4 w-4" />} accent="warning" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <GlassCard>
          <SectionTitle title="Calendar — Current Month" />
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <div key={i} className="text-[10px] font-semibold text-muted-foreground py-1">{d}</div>
            ))}
            {calendar.map((c, i) => {
              if (!c) return <div key={i} className="aspect-square" />;
              const color =
                c.status === "present" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30" :
                c.status === "absent" ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30" :
                c.status === "late" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" :
                "bg-muted/30 text-muted-foreground border-border/30";
              return (
                <div key={i} className={`aspect-square rounded-lg border flex flex-col items-center justify-center text-xs font-medium ${color}`}>
                  <span>{c.day}</span>
                  {c.status && <span className="text-[8px] capitalize">{c.status}</span>}
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3 mt-3 text-[10px]">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Present</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" /> Absent</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500" /> Late</span>
          </div>
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Subject-wise Attendance" />
          {data.subjectWise.length === 0 ? (
            <EmptyState title="No data" />
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
              {data.subjectWise.map(s => (
                <div key={s.subjectName}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium">{s.subjectName}</span>
                    <span className="text-muted-foreground">{s.present}/{s.total} • {s.percentage}%</span>
                  </div>
                  <ProgressBar value={s.percentage} accent={s.percentage >= 75 ? "success" : s.percentage >= 50 ? "warning" : "danger"} />
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard>
        <SectionTitle title="Recent Records" action={<TrendingUp className="h-4 w-4 text-muted-foreground" />} />
        {data.records.length === 0 ? (
          <EmptyState title="No attendance records" />
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
            {data.records.slice(0, 30).map(r => (
              <div key={r.id} className="flex items-center justify-between glass-soft rounded-xl p-3">
                <div>
                  <p className="text-sm font-medium">{new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  <p className="text-[11px] text-muted-foreground capitalize">{r.method} {r.confidence ? `• ${Math.round(r.confidence * 100)}% confidence` : ""}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
