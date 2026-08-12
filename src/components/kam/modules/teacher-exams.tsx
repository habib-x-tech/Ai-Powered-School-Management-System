"use client";
import { useState } from "react";
import { useApi, apiPost, apiPatch } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import type { ClassView, ExamView } from "@/types";

export function TeacherExams() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const { data: sessionData } = useApi<{ items: { id: string; name: string; isActive: boolean }[] }>("/api/sessions");
  const { data, loading, error, refetch } = useApi<{ items: ExamView[] }>("/api/exams");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [classId, setClassId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [type, setType] = useState("unit-test");
  const [maxMarks, setMaxMarks] = useState("100");
  const [passingMarks, setPassingMarks] = useState("40");

  const save = async (publish: boolean) => {
    if (!name || !classId || !sessionId) { toast.error("Fill all required fields"); return; }
    setSaving(true);
    try {
      await apiPost("/api/exams", {
        name, classId, sessionId, type,
        maxMarks: Number(maxMarks), passingMarks: Number(passingMarks),
      });
      if (publish) {
        // Optionally auto-publish — but we don't have the exam id here; teacher can publish from list
      }
      toast.success("Exam created.");
      setOpen(false); setName(""); setType("unit-test");
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  };

  const togglePublish = async (id: string, published: boolean) => {
    try {
      await apiPatch("/api/exams", { id, published });
      toast.success(published ? "Exam published." : "Exam unpublished.");
      refetch();
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Exams"
        subtitle="Create and manage examinations."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Exam</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Create New Exam</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label>Exam Name</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 glass-input" placeholder="e.g. Annual Examination 2025" />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Class</Label>
                    <Select value={classId} onValueChange={setClassId}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Session</Label>
                    <Select value={sessionId} onValueChange={setSessionId}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{sessionData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name}{s.isActive ? " (Active)" : ""}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Type</Label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unit-test">Unit Test</SelectItem>
                        <SelectItem value="half-yearly">Half-Yearly</SelectItem>
                        <SelectItem value="annual">Annual</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label>Max Marks</Label>
                      <Input type="number" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} className="mt-1 glass-input" />
                    </div>
                    <div>
                      <Label>Pass Marks</Label>
                      <Input type="number" value={passingMarks} onChange={(e) => setPassingMarks(e.target.value)} className="mt-1 glass-input" />
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={() => save(false)} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading exams…" rows={3} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? (
        <GlassCard><EmptyState title="No exams yet" /></GlassCard>
       ) : (
        <div className="space-y-3">
          {data.items.map(e => (
            <GlassCard key={e.id}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{e.name}</h3>
                    <StatusBadge status={e.published ? "published" : "draft"} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Class {e.className} • {e.sessionName} • {e.type.replace("-", " ")} • Max {e.maxMarks} • Pass {e.passingMarks}
                  </p>
                  {e.startDate && <p className="text-[11px] text-muted-foreground mt-1">From {new Date(e.startDate).toLocaleDateString()} to {e.endDate ? new Date(e.endDate).toLocaleDateString() : "—"}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button size="sm" variant={e.published ? "outline" : "default"} onClick={() => togglePublish(e.id, !e.published)}>
                    {e.published ? "Unpublish" : "Publish"}
                  </Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
