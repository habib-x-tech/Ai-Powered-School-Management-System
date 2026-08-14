"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatCard, ProgressBar, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { CalendarCheck, CheckCircle2, XCircle, Clock, Calendar } from "lucide-react";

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

  // Build a calendar grid for the month of the most recent record (or current month if no records)
  const referenceDate = data.records[0] ? new Date(data.records[0].date) : new Date();
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Monday-first
  const daysInMonth = lastDay.getDate();
  const monthName = referenceDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const calendar: (null | { day: number; status?: string })[] = [];
  for (let i = 0; i < startWeekday; i++) calendar.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const rec = data.records.find(r => new Date(r.date).toDateString() === date.toDateString());
    calendar.push({ day: d, status: rec?.status });
  }

  const isLow = data.percentage < 75 && data.total > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Attendance"
        subtitle="Track your attendance across subjects and dates."
        action={
          <div className="flex gap-1 glass-soft rounded-[0.75rem] p-1">
            {(["week", "month", "all"] as const).map(r => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-[0.5rem] text-xs font-semibold capitalize transition-colors ${range === r ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >{r}</button>
            ))}
          </div>
        }
      />

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Attendance" value={`${data.percentage}%`} icon={<CalendarCheck className="h-4 w-4" />} accent={data.total === 0 ? "default" : (data.percentage >= 75 ? "success" : "danger")} change={data.total > 0 ? `${data.present}/${data.total} days` : undefined} />
        <StatCard label="Present" value={data.present} icon={<CheckCircle2 className="h-4 w-4" />} accent="success" />
        <StatCard label="Absent" value={data.absent} icon={<XCircle className="h-4 w-4" />} accent="danger" />
        <StatCard label="Late" value={data.late} icon={<Clock className="h-4 w-4" />} accent="warning" />
      </div>

      {/* Low attendance warning */}
      {isLow && (
        <div className="flex items-start gap-2.5 rounded-[0.75rem] bg-amber-500/10 border border-amber-500/20 p-3.5">
          <CalendarCheck className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Attendance below 75%</p>
            <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-0.5">Please attend classes regularly to maintain the school's minimum attendance requirement.</p>
          </div>
        </div>
      )}

      {/* Calendar + Subject-wise */}
      <div className="grid lg:grid-cols-2 gap-4">
        <GlassCard>
          <SectionTitle title={monthName} />
          {data.records.length === 0 ? (
            <EmptyState title="No attendance this month" icon={<Calendar className="h-5 w-5" />} description="Records will appear here once your teachers mark attendance." />
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1 text-center">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <div key={i} className="text-[10px] font-bold text-muted-foreground py-1">{d}</div>
                ))}
                {calendar.map((c, i) => {
                  if (!c) return <div key={i} className="aspect-square" />;
                  const color =
                    c.status === "present" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30" :
                    c.status === "absent" ? "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30" :
                    c.status === "late" ? "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30" :
                    "bg-muted/40 text-muted-foreground/60 border-border/30";
                  return (
                    <div key={i} className={`aspect-square rounded-[0.4rem] border flex items-center justify-center text-xs font-semibold ${color}`}>
                      {c.day}
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-3 mt-3 text-[10px] text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-500/40 border border-emerald-500/50" /> Present</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-rose-500/40 border border-rose-500/50" /> Absent</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-amber-500/40 border border-amber-500/50" /> Late</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-muted/60 border border-border/40" /> No class</span>
              </div>
            </>
          )}
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Subject-wise" />
          {data.subjectWise.length === 0 ? (
            <EmptyState title="No subject data" />
          ) : (
            <div className="space-y-3">
              {data.subjectWise.map(s => (
                <div key={s.subjectName}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium">{s.subjectName}</span>
                    <span className="text-muted-foreground tabular-nums">{s.present}/{s.total} • <span className={s.percentage >= 75 ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-amber-600 dark:text-amber-400 font-semibold"}>{s.percentage}%</span></span>
                  </div>
                  <ProgressBar value={s.percentage} accent={s.percentage >= 75 ? "success" : s.percentage >= 50 ? "warning" : "danger"} />
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Recent records */}
      <GlassCard>
        <SectionTitle title="Recent Records" />
        {data.records.length === 0 ? (
          <EmptyState title="No attendance records yet" />
        ) : (
          <div className="space-y-1.5 max-h-80 overflow-y-auto">
            {data.records.slice(0, 20).map(r => (
              <div key={r.id} className="flex items-center justify-between glass-soft rounded-[0.6rem] p-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
                  <p className="text-[10px] text-muted-foreground capitalize">{r.method}{r.confidence ? ` • ${Math.round(r.confidence * 100)}% AI` : ""}</p>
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
