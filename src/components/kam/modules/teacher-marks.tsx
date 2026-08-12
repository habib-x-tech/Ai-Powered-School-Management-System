"use client";
import { useEffect, useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Save, Loader2, Calculator, FileText } from "lucide-react";
import { toast } from "sonner";
import type { ClassView, SubjectView, ExamView, StudentView } from "@/types";

export function TeacherMarks() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const { data: subjectData } = useApi<{ items: SubjectView[] }>("/api/subjects");
  const [classId, setClassId] = useState("");
  const [examId, setExamId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [maxMarks, setMaxMarks] = useState("100");

  const { data: examData } = useApi<{ items: ExamView[] }>(classId ? `/api/exams?classId=${classId}` : null);
  const { data: studentsData, loading } = useApi<{ items: StudentView[] }>(classId ? `/api/students?classId=${classId}` : null);
  const { data: existingMarks } = useApi<{ items: { studentId: string; marks: number; remarks: string | null }[] }>(examId && subjectId ? `/api/marks?examId=${examId}&subjectId=${subjectId}` : null);

  const [markMap, setMarkMap] = useState<Record<string, { marks: string; remarks: string }>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const map: Record<string, { marks: string; remarks: string }> = {};
    for (const m of existingMarks?.items ?? []) {
      map[m.studentId] = { marks: String(m.marks), remarks: m.remarks ?? "" };
    }
    setMarkMap(map);
  }, [existingMarks]);

  const saveAll = async () => {
    if (!examId || !subjectId || !studentsData) return;
    setSaving(true);
    try {
      const entries = studentsData.items
        .filter(s => markMap[s.id]?.marks !== undefined && markMap[s.id].marks !== "")
        .map(s => ({
          studentId: s.id,
          subjectId,
          marks: Number(markMap[s.id].marks),
          maxMarks: Number(maxMarks),
          remarks: markMap[s.id].remarks || null,
        }));
      if (entries.length === 0) { toast.error("Enter at least one mark."); setSaving(false); return; }
      await apiPost("/api/marks/bulk", { examId, entries });
      toast.success(`Saved ${entries.length} marks. Results auto-computed.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Marks Entry" subtitle="Enter subject-wise marks for an exam. Results are auto-computed." />

      <GlassCard>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-muted-foreground">Class</label>
            <Select value={classId} onValueChange={(v) => { setClassId(v); setExamId(""); }}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Exam</label>
            <Select value={examId} onValueChange={setExamId} disabled={!classId}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{examData?.items.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Subject</label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{subjectData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Max Marks</label>
            <Input type="number" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} className="mt-1 glass-input" />
          </div>
        </div>
      </GlassCard>

      {classId && examId && subjectId && (
        <GlassCard>
          <div className="flex items-center justify-between mb-3">
            <SectionTitle title={`Marks — ${studentsData?.items.length ?? 0} students`} />
            <div className="flex gap-2">
              <Button onClick={saveAll} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save Marks
              </Button>
            </div>
          </div>
          {loading ? <LoadingState label="Loading students…" rows={4} /> :
           !studentsData || studentsData.items.length === 0 ? <EmptyState title="No students in class" /> : (
            <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-2">
              {studentsData.items.map(s => {
                const cur = markMap[s.id] ?? { marks: "", remarks: "" };
                const pct = cur.marks ? Math.round((Number(cur.marks) / Number(maxMarks)) * 100) : null;
                return (
                  <div key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-2 glass-soft rounded-xl p-3">
                    <div className="flex-1 min-w-0 flex items-center gap-3">
                      <span className="text-xs font-mono text-muted-foreground w-8 shrink-0">{s.rollNumber}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{s.profile.name}</p>
                        <p className="text-[10px] text-muted-foreground">{s.admissionNo}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Input
                        type="number"
                        value={cur.marks}
                        onChange={(e) => setMarkMap(m => ({ ...m, [s.id]: { ...m[s.id] ?? { marks: "", remarks: "" }, marks: e.target.value } }))}
                        placeholder="0"
                        className="glass-input w-20 text-sm text-center"
                      />
                      <span className="text-xs text-muted-foreground">/ {maxMarks}</span>
                      {pct !== null && (
                        <span className={`text-xs font-bold w-12 text-right ${pct >= 75 ? "text-emerald-500" : pct >= 40 ? "text-amber-500" : "text-rose-500"}`}>{pct}%</span>
                      )}
                      <Input
                        value={cur.remarks}
                        onChange={(e) => setMarkMap(m => ({ ...m, [s.id]: { ...m[s.id] ?? { marks: "", remarks: "" }, remarks: e.target.value } }))}
                        placeholder="Remarks…"
                        className="glass-input w-32 text-xs hidden sm:block"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-3 flex items-center justify-end gap-2 text-xs text-muted-foreground">
            <Calculator className="h-3.5 w-3.5" /> Results will auto-compute after saving.
          </div>
        </GlassCard>
      )}

      {!classId && (
        <GlassCard>
          <EmptyState title="Select a class to begin" description="Choose class, exam, and subject above to enter marks." icon={<FileText className="h-5 w-5" />} />
        </GlassCard>
      )}
    </div>
  );
}
