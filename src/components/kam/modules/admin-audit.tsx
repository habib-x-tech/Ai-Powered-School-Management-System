"use client";
import { useState } from "react";
import { useApi } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollText, Search, Activity } from "lucide-react";

interface AuditEntry { id: string; actorId: string | null; actorName: string | null; actorRole: string | null; action: string; entity: string; entityId: string | null; metadata: string | null; ipAddress: string | null; createdAt: string }

const ACTION_LABELS: Record<string, string> = {
  LOGIN: "Login",
  LOGOUT: "Logout",
  PASSWORD_RESET: "Password Reset",
  STUDENT_CREATED: "Student Created",
  TEACHER_CREATED: "Teacher Created",
  EXAM_CREATED: "Exam Created",
  EXAM_PUBLISHED: "Exam Published",
  EXAM_UNPUBLISHED: "Exam Unpublished",
  RESULT_PUBLISHED: "Result Published",
  RESULT_UNPUBLISHED: "Result Unpublished",
  MARKS_UPDATED: "Marks Updated",
  MARKS_BULK_UPDATED: "Bulk Marks Entry",
  ATTENDANCE_SAVED: "Attendance Saved",
  QUIZ_CREATED: "Quiz Created",
  QUIZ_PUBLISHED: "Quiz Published",
  QUIZ_DELETED: "Quiz Deleted",
  NOTICE_CREATED: "Notice Created",
  SYLLABUS_CHAPTER_UPDATED: "Syllabus Updated",
  ANSWER_SHEET_UPLOADED: "Answer Sheet Uploaded",
  FACE_ENROLLED: "Face Enrolled",
  SEED_RUN: "Seed Run",
};

export function AdminAudit() {
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [search, setSearch] = useState("");
  const url = `/api/audit?${action ? `action=${action}&` : ""}${entity ? `entity=${entity}&` : ""}pageSize=100`;
  const { data, loading, error } = useApi<{ items: AuditEntry[]; total: number }>(url);

  const filtered = (data?.items ?? []).filter(e =>
    !search || (e.actorName ?? "").toLowerCase().includes(search.toLowerCase()) || e.action.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Log" subtitle="Track all sensitive actions across the portal." />

      <GlassCard className="bg-violet-50/30 dark:bg-violet-500/5">
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-muted-foreground">Action</label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All actions" /></SelectTrigger>
              <SelectContent>
                {Object.keys(ACTION_LABELS).map(a => <SelectItem key={a} value={a}>{ACTION_LABELS[a]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Entity</label>
            <Select value={entity} onValueChange={setEntity}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All entities" /></SelectTrigger>
              <SelectContent>
                {["auth", "student", "teacher", "exam", "result", "mark", "attendance", "quiz", "notice", "syllabusChapter", "answerSheet", "faceProfile"].map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Search Actor</label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Actor name…" className="glass-input pl-9" />
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard>
        <SectionTitle title={`${filtered.length} of ${data?.total ?? 0} entries`} action={<ScrollText className="h-4 w-4 text-muted-foreground" />} />
        {loading ? <LoadingState label="Loading…" rows={6} /> :
         error ? <EmptyState title="Failed to load" description={error} /> :
         filtered.length === 0 ? <EmptyState title="No entries match" /> : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
            {filtered.map(a => (
              <div key={a.id} className="flex items-start gap-3 glass-soft rounded-xl p-3">
                <Activity className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{ACTION_LABELS[a.action] || a.action}</p>
                    <span className="text-[10px] text-muted-foreground shrink-0">{new Date(a.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {a.actorName ?? "System"} • <span className="capitalize">{a.actorRole ?? "—"}</span> • {a.entity}{a.entityId ? ` (${a.entityId.slice(-6)})` : ""}
                  </p>
                  {a.metadata && a.metadata !== "{}" && (
                    <p className="text-[10px] text-muted-foreground mt-1 font-mono truncate">{a.metadata}</p>
                  )}
                </div>
                <StatusBadge status={a.action.includes("DELETE") ? "fail" : a.action.includes("CREATED") || a.action.includes("PUBLISHED") ? "pass" : "active"} />
              </div>
            ))}
          </div>
         )}
      </GlassCard>
    </div>
  );
}
