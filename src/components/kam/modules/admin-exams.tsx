"use client";
import { useState } from "react";
import { useApi, apiPost, apiPatch } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Loader2, Send, Award } from "lucide-react";
import { toast } from "sonner";
import type { ClassView, ExamView } from "@/types";

export function AdminExams() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const { data: sessionData } = useApi<{ items: { id: string; name: string; isActive: boolean }[] }>("/api/sessions");
  const { data, loading, error, refetch } = useApi<{ items: ExamView[] }>("/api/exams");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", classId: "", sessionId: "", type: "unit-test", maxMarks: "100", passingMarks: "40" });

  const create = async () => {
    if (!form.name || !form.classId || !form.sessionId) { toast.error("Fill required fields"); return; }
    setSaving(true);
    try {
      await apiPost("/api/exams", { ...form, maxMarks: Number(form.maxMarks), passingMarks: Number(form.passingMarks) });
      toast.success("Exam created.");
      setOpen(false); setForm({ name: "", classId: "", sessionId: "", type: "unit-test", maxMarks: "100", passingMarks: "40" });
      refetch();
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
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
        subtitle="Create and publish examinations."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Exam</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Create Exam</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div><Label>Exam Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1 glass-input" /></div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Class *</Label><Select value={form.classId} onValueChange={(v) => setForm(f => ({ ...f, classId: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
                  </Select></div>
                  <div><Label>Session *</Label><Select value={form.sessionId} onValueChange={(v) => setForm(f => ({ ...f, sessionId: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{sessionData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select></div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div><Label>Type</Label><Select value={form.type} onValueChange={(v) => setForm(f => ({ ...f, type: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="unit-test">Unit Test</SelectItem><SelectItem value="half-yearly">Half-Yearly</SelectItem><SelectItem value="annual">Annual</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent>
                  </Select></div>
                  <div><Label>Max Marks</Label><Input type="number" value={form.maxMarks} onChange={(e) => setForm(f => ({ ...f, maxMarks: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>Pass Marks</Label><Input type="number" value={form.passingMarks} onChange={(e) => setForm(f => ({ ...f, passingMarks: e.target.value }))} className="mt-1 glass-input" /></div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />} Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading exams…" /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? <GlassCard className="bg-violet-50/20 dark:bg-violet-500/3"><EmptyState icon={<Award className="h-6 w-6" />} title="No exams yet" description="Create a new exam to get started." /></GlassCard> : (
        <div className="space-y-3">
          {data.items.map(e => (
            <GlassCard key={e.id}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{e.name}</h3>
                    <StatusBadge status={e.published ? "published" : "draft"} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">Class {e.className} • {e.sessionName} • {e.type.replace("-", " ")} • Max {e.maxMarks}</p>
                </div>
                <Button size="sm" variant={e.published ? "outline" : "default"} onClick={() => togglePublish(e.id, !e.published)}>
                  {e.published ? "Unpublish" : <><Send className="h-3.5 w-3.5 mr-1" /> Publish</>}
                </Button>
              </div>
            </GlassCard>
          ))}
        </div>
       )}
    </div>
  );
}
