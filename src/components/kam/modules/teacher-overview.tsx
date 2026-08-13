"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, StatCard, EmptyState, LoadingState, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { Users, CalendarCheck, BookOpen, BookMarked, FileText, Clock, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

interface TeacherDashboard {
  role: "teacher";
  stats: {
    assignedClasses: number; totalStudents: number; todaySessions: number;
    todayAttendancePct: number; pendingAnswerSheets: number; syllabusProgress: number;
    averagePerformance: number; totalQuizzes: number;
  };
  assignments: { className: string; subjectName: string; students: number }[];
  todayTimetable: { period: number; subjectName: string | null; className: string; section: string | null; room: string | null; startTime: string; endTime: string }[];
  recentQuizzes: { id: string; title: string; className: string | null; attempts: number; status: string }[];
  classTeacherOf: string | null;
}

export function TeacherOverview({ onNavigate }: { onNavigate: (k: string) => void }) {
  const { data, loading, error } = useApi<TeacherDashboard>("/api/dashboard");

  if (loading) return <LoadingState label="Loading dashboard…" rows={4} />;
  if (error || !data) return <EmptyState title="Unable to load dashboard" description={error || undefined} />;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard className="relative overflow-hidden">
          <div className="absolute -top-16 -right-16 h-40 w-40 rounded-full bg-primary/15 blur-3xl" />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Good day,</p>
              <h2 className="text-2xl font-bold">Teacher</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {data.assignments.length} classes assigned • {data.classTeacherOf ? `Class teacher of ${data.classTeacherOf}` : "No class teacher assignment"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onNavigate("attendance")} size="sm" variant="outline">
                <CalendarCheck className="h-4 w-4 mr-2" /> Take Attendance
              </Button>
              <Button onClick={() => onNavigate("marks")} size="sm">
                <FileText className="h-4 w-4 mr-2" /> Enter Marks
              </Button>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="animate-spring-in stagger-1"><StatCard label="Students" value={data.stats.totalStudents} icon={<Users className="h-4 w-4" />} accent="info" change={`${data.stats.assignedClasses} classes`} /></div>
        <div className="animate-spring-in stagger-2"><StatCard label="Today's Attendance" value={data.stats.todaySessions === 0 ? "—" : `${data.stats.todayAttendancePct}%`} icon={<CalendarCheck className="h-4 w-4" />} accent={data.stats.todaySessions === 0 ? "default" : (data.stats.todayAttendancePct >= 75 ? "success" : "warning")} change={`${data.stats.todaySessions} sessions`} /></div>
        <div className="animate-spring-in stagger-3"><StatCard label="Pending Sheets" value={data.stats.pendingAnswerSheets} icon={<FileText className="h-4 w-4" />} accent={data.stats.pendingAnswerSheets > 0 ? "warning" : "success"} /></div>
        <div className="animate-spring-in stagger-4"><StatCard label="Avg Performance" value={`${data.stats.averagePerformance}%`} icon={<BookOpen className="h-4 w-4" />} accent="default" /></div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <GlassCard className="lg:col-span-2">
          <SectionTitle title="Today's Timetable" action={<button onClick={() => onNavigate("attendance")} className="text-xs text-primary flex items-center gap-1">Take attendance <ArrowRight className="h-3 w-3" /></button>} />
          {data.todayTimetable.length === 0 ? (
            <EmptyState title="No classes today" icon={<Clock className="h-5 w-5" />} />
          ) : (
            <div className="space-y-2">
              {data.todayTimetable.map(t => (
                <div key={t.period} className="flex items-center gap-3 glass-soft rounded-xl p-3">
                  <div className="rounded-lg bg-primary/15 text-primary p-2 text-[10px] font-mono shrink-0">P{t.period}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{t.subjectName ?? "—"}</p>
                    <p className="text-[11px] text-muted-foreground">Class {t.className}{t.section ? ` • Sec ${t.section}` : ""} • {t.startTime}–{t.endTime}{t.room ? ` • ${t.room}` : ""}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Recent Quizzes" action={<button onClick={() => onNavigate("quizzes")} className="text-xs text-primary">All</button>} />
          {data.recentQuizzes.length === 0 ? (
            <EmptyState title="No quizzes yet" />
          ) : (
            <div className="space-y-2">
              {data.recentQuizzes.map(q => (
                <div key={q.id} className="glass-soft rounded-xl p-3">
                  <p className="text-sm font-medium truncate">{q.title}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-[11px] text-muted-foreground">{q.className ?? "—"} • {q.attempts} attempts</p>
                    <StatusBadge status={q.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      <GlassCard>
        <SectionTitle title="Class Assignments" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {data.assignments.map((a, i) => (
            <div key={i} className="glass-soft rounded-xl p-3">
              <p className="text-sm font-medium">Class {a.className}</p>
              <p className="text-[11px] text-muted-foreground">{a.subjectName} • {a.students} students</p>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}

void BookMarked;
