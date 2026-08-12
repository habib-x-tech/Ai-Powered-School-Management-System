"use client";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle } from "@/components/kam/primitives";
import { CalendarDays, Clock, MapPin, User as UserIcon } from "lucide-react";

interface Slot {
  id: string; day: string; period: number; subjectName: string | null;
  teacherName: string | null; room: string | null; startTime: string; endTime: string;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export function StudentSchedule() {
  const { data, loading, error } = useApi<{ items: Slot[] }>("/api/timetable");

  if (loading) return <LoadingState label="Loading timetable…" />;
  if (error || !data) return <EmptyState title="Unable to load timetable" description={error || undefined} />;

  const byDay = new Map<string, Slot[]>();
  for (const d of DAYS) byDay.set(d, []);
  for (const s of data.items) {
    const arr = byDay.get(s.day) ?? [];
    arr.push(s);
    byDay.set(s.day, arr);
  }
  for (const arr of byDay.values()) arr.sort((a, b) => a.period - b.period);

  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });

  return (
    <div className="space-y-6">
      <PageHeader title="Schedule" subtitle="Your weekly class timetable." />

      <GlassCard>
        <SectionTitle title={`Today — ${today}`} />
        {(byDay.get(today) ?? []).length === 0 ? (
          <EmptyState title="No classes scheduled today" icon={<CalendarDays className="h-5 w-5" />} />
        ) : (
          <div className="space-y-2">
            {(byDay.get(today) ?? []).map(s => (
              <div key={s.id} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                <div className="rounded-lg bg-primary/15 text-primary p-2 text-[10px] font-mono shrink-0">P{s.period}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{s.subjectName ?? "—"}</p>
                  <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground mt-0.5">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {s.startTime} – {s.endTime}</span>
                    {s.teacherName && <span className="flex items-center gap-1"><UserIcon className="h-3 w-3" /> {s.teacherName}</span>}
                    {s.room && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {s.room}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAYS.filter(d => d !== today).map(day => {
          const slots = byDay.get(day) ?? [];
          return (
            <GlassCard key={day}>
              <SectionTitle title={day} />
              {slots.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3 text-center">No classes</p>
              ) : (
                <div className="space-y-1.5">
                  {slots.map(s => (
                    <div key={s.id} className="flex items-center gap-2 text-xs glass-soft rounded-lg p-2">
                      <span className="font-mono text-[10px] text-muted-foreground w-12 shrink-0">{s.startTime}</span>
                      <span className="font-medium flex-1 min-w-0 truncate">{s.subjectName ?? "—"}</span>
                      {s.room && <span className="text-[10px] text-muted-foreground">{s.room}</span>}
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
