"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle, ProgressBar } from "@/components/kam/primitives";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Users, CalendarCheck, Mail, Phone, User as UserIcon } from "lucide-react";
import type { ClassView, StudentView } from "@/types";

export function TeacherStudents() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [classId, setClassId] = useState<string>("");
  const [sectionId, setSectionId] = useState<string>("");
  const [search, setSearch] = useState("");

  const url = `/api/students?${classId ? `classId=${classId}&` : ""}${sectionId ? `sectionId=${sectionId}&` : ""}${search ? `search=${encodeURIComponent(search)}&` : ""}`;
  const { data, loading, error } = useApi<{ items: StudentView[]; total: number }>(url);

  return (
    <div className="space-y-6">
      <PageHeader title="Students" subtitle="View and manage students in your assigned classes." />

      <GlassCard>
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-muted-foreground">Class</label>
            <Select value={classId} onValueChange={(v) => { setClassId(v); setSectionId(""); }}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All classes" /></SelectTrigger>
              <SelectContent>
                {classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Section</label>
            <Select value={sectionId} onValueChange={setSectionId} disabled={!classId}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All sections" /></SelectTrigger>
              <SelectContent>
                {classData?.items.find(c => c.id === classId)?.sections.map(s => <SelectItem key={s.id} value={s.id}>Section {s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Search</label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, roll, admission…" className="glass-input pl-9" />
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard>
        <SectionTitle title={`${data?.total ?? 0} Students`} action={<Users className="h-4 w-4 text-muted-foreground" />} />
        {loading ? <LoadingState label="Loading students…" rows={4} /> :
         error ? <EmptyState title="Failed to load" description={error} /> :
         !data || data.items.length === 0 ? <EmptyState title="No students found" /> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[70vh] overflow-y-auto pr-2">
            {data.items.map(s => {
              const initials = s.profile.name.split(" ").map(w => w[0]).slice(0, 2).join("");
              return (
                <div key={s.id} className="glass-soft rounded-xl p-3 hover-lift">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{s.profile.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">Roll {s.rollNumber} • {s.admissionNo}</p>
                      <div className="flex flex-wrap gap-2 mt-1 text-[10px] text-muted-foreground">
                        <span>Class {s.className}{s.sectionName ? `/${s.sectionName}` : ""}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mt-3 text-[10px]">
                    {s.guardianPhone && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Phone className="h-2.5 w-2.5" /> {s.guardianPhone}
                      </div>
                    )}
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Mail className="h-2.5 w-2.5" /> <span className="truncate">{s.profile.email}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
         )}
      </GlassCard>
    </div>
  );
}

void UserIcon;
void CalendarCheck;
