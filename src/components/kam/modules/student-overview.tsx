"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, StatCard, EmptyState, LoadingState, ProgressBar, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { CalendarCheck, GraduationCap, BookOpen, BookMarked, Bell, Calendar, AlertTriangle, ArrowRight } from "lucide-react";

interface StudentDashboard {
  role: "student";
  student: { name: string; className: string; sectionName: string | null; rollNumber: string; admissionNo: string; photo: string | null };
  stats: {
    attendancePct: number; attendanceWarning: boolean; avgMarks: number;
    avgQuiz: number; syllabusPct: number; totalQuizzes: number; upcomingQuizzes: number;
  };
  attendance: { present: number; absent: number; total: number; percentage: number };
  upcomingQuizzes: { id: string; title: string; subjectName: string | null; duration: number; endTime: string; questions: number; attempted: boolean }[];
  recentResults: { id: string; examName: string; examType: string; percentage: number; grade: string; rank: number | null; status: string }[];
  todayTimetable: { period: number; subjectName: string | null; teacherName: string | null; room: string | null; startTime: string; endTime: string }[];
  notices: { id: string; title: string; category: string; pinned: boolean; publishDate: string }[];
}

export function StudentOverview({ onNavigate }: { onNavigate: (k: string) => void }) {
  const { data, loading, error } = useApi<StudentDashboard>("/api/dashboard");

  if (loading) return <LoadingState label="Loading dashboard…" rows={4} />;
  if (error || !data) return <EmptyState title="Unable to load dashboard" description={error || undefined} />;

  return (
    <div className="space-y-6">
      {/* Welcome — highlighted banner with avatar */}
      <div className="animate-fade-in">
        <div
          className="relative overflow-hidden rounded-[1.25rem] border border-primary/20 p-5 sm:p-6"
          style={{
            background: "linear-gradient(135deg, oklch(0.52 0.21 275 / 0.08) 0%, oklch(0.96 0.005 265 / 0.5) 40%, oklch(0.62 0.20 290 / 0.06) 100%)",
            boxShadow: "0 1px 0 0 oklch(1 0 0 / 0.4) inset, 0 4px 12px -2px oklch(0.15 0.01 260 / 0.06)",
          }}
        >
          {/* Decorative glow */}
          <div className="hidden lg:block absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/12 blur-3xl pointer-events-none" aria-hidden="true" />
          <div className="relative flex items-center gap-4 sm:gap-5">
            {/* Avatar with photo option */}
            <div className="shrink-0">
              {data.student.photo ? (
                <img
                  src={data.student.photo}
                  alt={data.student.name}
                  className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl object-cover ring-2 ring-primary/20 shadow-md"
                />
              ) : (
                <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-white font-bold text-lg sm:text-xl shadow-md ring-2 ring-primary/20">
                  {data.student.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase()}
                </div>
              )}
            </div>
            {/* Name + info — name is bigger now */}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-muted-foreground font-medium">Welcome back,</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-0.5">{data.student.name}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Class {data.student.className}{data.student.sectionName ? ` • Sec ${data.student.sectionName}` : ""} • Roll {data.student.rollNumber}
              </p>
            </div>
            {/* Admission no on the right */}
            <div className="text-right shrink-0 hidden sm:block">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Admission</p>
              <p className="font-mono text-sm font-semibold text-foreground mt-0.5">{data.student.admissionNo}</p>
            </div>
          </div>
          {data.stats.attendanceWarning && (
            <div className="mt-4 flex items-start gap-2.5 rounded-[0.75rem] bg-amber-500/10 border border-amber-500/20 p-3">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Your attendance is <strong>{data.stats.attendancePct}%</strong> — below the 75% minimum. Please attend classes regularly.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="animate-spring-in stagger-1"><StatCard label="Attendance" value={`${data.stats.attendancePct}%`} icon={<CalendarCheck className="h-4 w-4" />} accent={data.stats.attendancePct >= 75 ? "success" : (data.stats.attendancePct === 0 ? "info" : "warning")} change={`${data.attendance.present}/${data.attendance.total} days`} trend={data.stats.attendancePct >= 75 ? "up" : "neutral"} /></div>
        <div className="animate-spring-in stagger-2"><StatCard label="Avg Marks" value={`${data.stats.avgMarks}%`} icon={<GraduationCap className="h-4 w-4" />} accent="info" change="All exams" /></div>
        <div className="animate-spring-in stagger-3"><StatCard label="Quiz Avg" value={`${data.stats.avgQuiz}%`} icon={<BookOpen className="h-4 w-4" />} accent="violet" change={`${data.stats.totalQuizzes} taken`} /></div>
        <div className="animate-spring-in stagger-4"><StatCard label="Syllabus" value={`${data.stats.syllabusPct}%`} icon={<BookMarked className="h-4 w-4" />} accent="warning" change="Completed" /></div>
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Upcoming Quizzes — subtle lavender tint */}
          <GlassCard className="bg-violet-50/40 dark:bg-violet-500/5">
            <SectionTitle title="Upcoming Quizzes" action={<button onClick={() => onNavigate("quizzes")} className="text-xs text-primary flex items-center gap-1">View all <ArrowRight className="h-3 w-3" /></button>} />
            {data.upcomingQuizzes.length === 0 ? (
              <EmptyState title="No upcoming quizzes" description="You're all caught up!" />
            ) : (
              <div className="space-y-2">
                {data.upcomingQuizzes.slice(0, 4).map(q => (
                  <div key={q.id} className="flex items-center justify-between bg-violet-50/60 dark:bg-violet-500/8 border border-violet-200/40 dark:border-violet-500/10 rounded-xl p-3 hover-lift">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0 rounded-lg bg-violet-500/15 p-2 text-violet-600 dark:text-violet-400">
                        <BookOpen className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{q.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {q.subjectName ?? "General"} • {q.questions} questions • {q.duration} min
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      {q.attempted ? (
                        <StatusBadge status="evaluated" />
                      ) : (
                        <button
                          onClick={() => onNavigate("quizzes")}
                          className="text-xs rounded-lg bg-primary text-primary-foreground px-3 py-1.5 font-medium"
                        >
                          Take quiz
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Recent Results — subtle blue/green tint */}
          <GlassCard className="bg-sky-50/40 dark:bg-sky-500/5">
            <SectionTitle title="Recent Results" action={<button onClick={() => onNavigate("results")} className="text-xs text-primary flex items-center gap-1">View all <ArrowRight className="h-3 w-3" /></button>} />
            {data.recentResults.length === 0 ? (
              <EmptyState title="No results yet" />
            ) : (
              <div className="space-y-2">
                {data.recentResults.map(r => (
                  <div key={r.id} className="flex items-center justify-between bg-sky-50/60 dark:bg-sky-500/8 border border-sky-200/40 dark:border-sky-500/10 rounded-xl p-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0 rounded-lg bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
                        <GraduationCap className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{r.examName}</p>
                        <p className="text-xs text-muted-foreground capitalize">{r.examType.replace("-", " ")}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-bold tabular-nums">{Math.round(r.percentage)}%</p>
                        <p className="text-[10px] text-muted-foreground">Grade {r.grade}{r.rank ? ` • Rank ${r.rank}` : ""}</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>

        <div className="space-y-4">
          {/* Today's Schedule — mixed pastel period indicators */}
          <GlassCard>
            <SectionTitle title="Today's Schedule" action={<button onClick={() => onNavigate("schedule")} className="text-xs text-primary">Full</button>} />
            {data.todayTimetable.length === 0 ? (
              <EmptyState title="No classes today" icon={<Calendar className="h-5 w-5" />} />
            ) : (
              <div className="space-y-2">
                {data.todayTimetable.map((t, i) => {
                  // Cycle through soft pastel colors for period indicators
                  const periodColors = [
                    "bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400",
                    "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
                    "bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400",
                    "bg-violet-100 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400",
                    "bg-sky-100 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400",
                    "bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400",
                  ];
                  const periodColor = periodColors[i % periodColors.length];
                  return (
                    <div key={t.period} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                      <div className={`rounded-lg p-1.5 text-[10px] font-mono font-semibold ${periodColor}`}>
                        P{t.period}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{t.subjectName ?? "—"}</p>
                        <p className="text-[11px] text-muted-foreground">{t.teacherName ?? "—"} • {t.startTime} – {t.endTime}{t.room ? ` • ${t.room}` : ""}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassCard>

          {/* Notices — soft cream/yellow tint */}
          <GlassCard className="bg-amber-50/40 dark:bg-amber-500/5">
            <SectionTitle title="Notices" action={<button onClick={() => onNavigate("notices")} className="text-xs text-primary">All</button>} />
            {data.notices.length === 0 ? (
              <EmptyState title="No notices" />
            ) : (
              <div className="space-y-2">
                {data.notices.map(n => (
                  <div key={n.id} className="bg-amber-50/60 dark:bg-amber-500/8 border border-amber-200/40 dark:border-amber-500/10 rounded-xl p-3">
                    <div className="flex items-start gap-2">
                      {n.pinned && <Bell className="h-3 w-3 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{n.title}</p>
                        <p className="text-[10px] text-muted-foreground capitalize">{n.category} • {new Date(n.publishDate).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
