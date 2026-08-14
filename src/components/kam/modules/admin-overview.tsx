"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, StatCard, EmptyState, LoadingState, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { Users, GraduationCap, BookOpen, CalendarCheck, Award, FileText, BookMarked, TrendingUp, ArrowRight, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Area, AreaChart, CartesianGrid } from "recharts";

interface AdminDashboard {
  role: "admin";
  stats: {
    totalStudents: number; totalTeachers: number; totalClasses: number;
    todayAttendance: number; upcomingExams: number; pendingAnswerSheets: number;
    syllabusProgress: number; averagePerformance: number;
  };
  trend: { date: string; present: number; total: number }[];
  classPerformance: { name: string; avg: number }[];
  upcomingExams: { id: string; name: string; className: string; startDate: string | null }[];
  recentActivity: { id: string; action: string; actorName: string | null; actorRole: string | null; entity: string; createdAt: string }[];
  recentAttendance: { id: string; className: string; teacherName: string; date: string; method: string; presentCount: number; totalCount: number }[];
}

export function AdminOverview({ onNavigate }: { onNavigate: (k: string) => void }) {
  const { data, loading, error } = useApi<AdminDashboard>("/api/dashboard");

  if (loading) return <LoadingState label="Loading dashboard…" rows={4} />;
  if (error || !data) return <EmptyState title="Unable to load dashboard" description={error || undefined} />;

  const trendData = data.trend.map(t => ({
    date: new Date(t.date).toLocaleDateString("en-US", { weekday: "short" }),
    attendance: t.total ? Math.round((t.present / t.total) * 100) : 0,
  }));

  return (
    <div className="space-y-6">
      <div className="animate-fade-in">
        <GlassCard className="relative overflow-hidden">
          <div className="hidden lg:block absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl pointer-events-none" aria-hidden="true" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">School Overview</p>
              <h2 className="text-2xl font-bold">Kaliachak Abasik Mission</h2>
              <p className="text-sm text-muted-foreground mt-0.5">Academic Session 2025-2026 • {data.stats.totalStudents} students • {data.stats.totalTeachers} teachers</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onNavigate("students")} variant="outline" size="sm"><Users className="h-4 w-4 mr-2" /> Students</Button>
              <Button onClick={() => onNavigate("attendance")} size="sm"><CalendarCheck className="h-4 w-4 mr-2" /> Attendance</Button>
              <Button onClick={() => onNavigate("reports")} size="sm" variant="outline"><TrendingUp className="h-4 w-4 mr-2" /> Reports</Button>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="animate-spring-in stagger-1"><StatCard label="Total Students" value={data.stats.totalStudents} icon={<Users className="h-4 w-4" />} accent="info" /></div>
        <div className="animate-spring-in stagger-2"><StatCard label="Total Teachers" value={data.stats.totalTeachers} icon={<GraduationCap className="h-4 w-4" />} accent="success" /></div>
        <div className="animate-spring-in stagger-3"><StatCard label="Total Classes" value={data.stats.totalClasses} icon={<BookOpen className="h-4 w-4" />} /></div>
        <div className="animate-spring-in stagger-4"><StatCard label="Today's Attendance" value={data.stats.todayAttendance === 0 ? "—" : `${data.stats.todayAttendance}%`} icon={<CalendarCheck className="h-4 w-4" />} accent={data.stats.todayAttendance === 0 ? "default" : (data.stats.todayAttendance >= 75 ? "success" : "warning")} /></div>
        <div className="animate-spring-in stagger-1"><StatCard label="Upcoming Exams" value={data.stats.upcomingExams} icon={<Award className="h-4 w-4" />} accent="default" /></div>
        <div className="animate-spring-in stagger-2"><StatCard label="Pending Answer Sheets" value={data.stats.pendingAnswerSheets} icon={<FileText className="h-4 w-4" />} accent={data.stats.pendingAnswerSheets > 0 ? "warning" : "success"} /></div>
        <div className="animate-spring-in stagger-3"><StatCard label="Syllabus Progress" value={`${data.stats.syllabusProgress}%`} icon={<BookMarked className="h-4 w-4" />} accent={data.stats.syllabusProgress >= 75 ? "success" : "default"} /></div>
        <div className="animate-spring-in stagger-4"><StatCard label="Average Performance" value={`${data.stats.averagePerformance}%`} icon={<TrendingUp className="h-4 w-4" />} accent="info" /></div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <GlassCard className="lg:col-span-2">
          <SectionTitle title="Attendance Trend — Last 7 days" />
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.01 270 / 0.2)" vertical={false} />
              <XAxis dataKey="date" stroke="oklch(0.45 0.01 270)" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="oklch(0.45 0.01 270)" fontSize={11} tickLine={false} axisLine={false} unit="%" />
              <Tooltip contentStyle={{ background: "#fff", border: "1px solid oklch(0.86 0.008 270)", borderRadius: "12px", fontSize: "12px", color: "#111", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
              <Area type="monotone" dataKey="attendance" stroke="#4F46E5" strokeWidth={2.5} fill="url(#attGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Class Performance" action={<button onClick={() => onNavigate("reports")} className="text-xs text-primary">All</button>} />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.classPerformance} layout="vertical" margin={{ left: 0, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.5 0.01 270 / 0.2)" horizontal={false} />
              <XAxis type="number" stroke="oklch(0.45 0.01 270)" fontSize={11} tickLine={false} axisLine={false} unit="%" />
              <YAxis type="category" dataKey="name" stroke="oklch(0.45 0.01 270)" fontSize={11} tickLine={false} axisLine={false} width={28} />
              <Tooltip contentStyle={{ background: "#fff", border: "1px solid oklch(0.86 0.008 270)", borderRadius: "12px", fontSize: "12px", color: "#111", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
              <Bar dataKey="avg" fill="#F59E0B" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </GlassCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <GlassCard>
          <SectionTitle title="Upcoming Exams" action={<button onClick={() => onNavigate("exams")} className="text-xs text-primary flex items-center gap-1">View all <ArrowRight className="h-3 w-3" /></button>} />
          {data.upcomingExams.length === 0 ? (
            <EmptyState title="No upcoming exams" />
          ) : (
            <div className="space-y-2">
              {data.upcomingExams.map(e => (
                <div key={e.id} className="flex items-center justify-between glass-soft rounded-xl p-3">
                  <div>
                    <p className="text-sm font-medium">{e.name}</p>
                    <p className="text-[11px] text-muted-foreground">Class {e.className} • {e.startDate ? new Date(e.startDate).toLocaleDateString() : "TBD"}</p>
                  </div>
                  <Award className="h-4 w-4 text-amber-500" />
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Recent Activity" action={<button onClick={() => onNavigate("audit")} className="text-xs text-primary flex items-center gap-1">Audit log <ArrowRight className="h-3 w-3" /></button>} />
          {data.recentActivity.length === 0 ? (
            <EmptyState title="No recent activity" />
          ) : (
            <div className="space-y-2">
              {data.recentActivity.map(a => (
                <div key={a.id} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                  <Activity className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium">{a.action.replace(/_/g, " ").toLowerCase()}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {a.actorName ?? "System"} ({a.actorRole ?? "—"}) • {a.entity} • {new Date(a.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard>
        <SectionTitle title="Recent Attendance Sessions" />
        {data.recentAttendance.length === 0 ? (
          <EmptyState title="No attendance recorded" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border/60">
                <th className="py-2.5 px-2">Class</th><th className="px-2">Teacher</th><th className="px-2">Date</th><th className="px-2">Method</th><th className="px-2 text-right">Attendance</th>
              </tr></thead>
              <tbody>
                {data.recentAttendance.map((s, i) => (
                  <tr key={s.id} className={`border-b border-border/30 hover:bg-indigo-500/8 dark:hover:bg-indigo-500/10 transition-colors ${i % 2 === 1 ? "bg-muted/30 dark:bg-white/3" : ""}`}>
                    <td className="py-2.5 px-2 font-medium">Class {s.className}</td>
                    <td className="px-2 text-xs">{s.teacherName}</td>
                    <td className="px-2 text-xs">{new Date(s.date).toLocaleDateString()}</td>
                    <td className="px-2"><StatusBadge status={s.method === "manual" ? "active" : "in-review"} /></td>
                    <td className="px-2 text-right text-xs font-medium tabular-nums">{s.presentCount}/{s.totalCount}</td>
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
