"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, StatCard, EmptyState, LoadingState, ProgressBar, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { CalendarCheck, GraduationCap, BookOpen, BookMarked, Bell, Calendar, AlertTriangle, ArrowRight, Clock } from "lucide-react";
import { motion } from "framer-motion";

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
      {/* Welcome */}
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard className="relative overflow-hidden">
          <div className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Welcome back,</p>
              <h2 className="text-2xl font-bold">{data.student.name}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Class {data.student.className}{data.student.sectionName ? ` • Sec ${data.student.sectionName}` : ""} • Roll {data.student.rollNumber}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Admission No.</p>
              <p className="font-mono text-sm font-medium">{data.student.admissionNo}</p>
            </div>
          </div>
          {data.stats.attendanceWarning && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3">
              <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Your attendance is below the school threshold ({data.stats.attendancePct}%). Please attend classes regularly to avoid academic consequences.
              </p>
            </div>
          )}
        </GlassCard>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="animate-spring-in stagger-1"><StatCard label="Attendance" value={`${data.stats.attendancePct}%`} icon={<CalendarCheck className="h-4 w-4" />} accent={data.stats.attendancePct >= 75 ? "success" : (data.stats.attendancePct === 0 ? "default" : "warning")} change={`${data.attendance.present}/${data.attendance.total} days present`} trend={data.stats.attendancePct >= 75 ? "up" : "neutral"} /></div>
        <div className="animate-spring-in stagger-2"><StatCard label="Average Marks" value={`${data.stats.avgMarks}%`} icon={<GraduationCap className="h-4 w-4" />} accent="info" change="Across all exams" /></div>
        <div className="animate-spring-in stagger-3"><StatCard label="Quiz Average" value={`${data.stats.avgQuiz}%`} icon={<BookOpen className="h-4 w-4" />} accent="default" change={`${data.stats.totalQuizzes} quizzes taken`} /></div>
        <div className="animate-spring-in stagger-4"><StatCard label="Syllabus" value={`${data.stats.syllabusPct}%`} icon={<BookMarked className="h-4 w-4" />} accent={data.stats.syllabusPct >= 75 ? "success" : "default"} change="Overall completion" /></div>
      </div>

      {/* Main grid */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <GlassCard>
            <SectionTitle title="Upcoming Quizzes" action={<button onClick={() => onNavigate("quizzes")} className="text-xs text-primary flex items-center gap-1">View all <ArrowRight className="h-3 w-3" /></button>} />
            {data.upcomingQuizzes.length === 0 ? (
              <EmptyState title="No upcoming quizzes" description="You're all caught up!" />
            ) : (
              <div className="space-y-2">
                {data.upcomingQuizzes.slice(0, 4).map(q => (
                  <div key={q.id} className="flex items-center justify-between glass-soft rounded-xl p-3 hover-lift">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{q.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {q.subjectName ?? "General"} • {q.questions} questions • {q.duration} min
                      </p>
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

          <GlassCard>
            <SectionTitle title="Recent Results" action={<button onClick={() => onNavigate("results")} className="text-xs text-primary flex items-center gap-1">View all <ArrowRight className="h-3 w-3" /></button>} />
            {data.recentResults.length === 0 ? (
              <EmptyState title="No results yet" />
            ) : (
              <div className="space-y-2">
                {data.recentResults.map(r => (
                  <div key={r.id} className="flex items-center justify-between glass-soft rounded-xl p-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{r.examName}</p>
                      <p className="text-xs text-muted-foreground capitalize">{r.examType.replace("-", " ")}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-bold">{r.percentage}%</p>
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
          <GlassCard>
            <SectionTitle title="Today's Schedule" action={<button onClick={() => onNavigate("schedule")} className="text-xs text-primary">Full</button>} />
            {data.todayTimetable.length === 0 ? (
              <EmptyState title="No classes today" icon={<Calendar className="h-5 w-5" />} />
            ) : (
              <div className="space-y-2">
                {data.todayTimetable.map(t => (
                  <div key={t.period} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                    <div className="rounded-lg bg-primary/15 text-primary p-1.5 text-[10px] font-mono">
                      P{t.period}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{t.subjectName ?? "—"}</p>
                      <p className="text-[11px] text-muted-foreground">{t.teacherName ?? "—"} • {t.startTime} – {t.endTime}{t.room ? ` • ${t.room}` : ""}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <GlassCard>
            <SectionTitle title="Notices" action={<button onClick={() => onNavigate("notices")} className="text-xs text-primary">All</button>} />
            {data.notices.length === 0 ? (
              <EmptyState title="No notices" />
            ) : (
              <div className="space-y-2">
                {data.notices.map(n => (
                  <div key={n.id} className="glass-soft rounded-xl p-3">
                    <div className="flex items-start gap-2">
                      {n.pinned && <Bell className="h-3 w-3 text-primary mt-1 shrink-0" />}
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
