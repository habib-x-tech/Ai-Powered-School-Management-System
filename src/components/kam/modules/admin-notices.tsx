"use client";
import { useState } from "react";
import { useApi, apiPost, apiDelete } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Pin, Send, Loader2, Bell } from "lucide-react";
import { toast } from "sonner";
import type { ClassView } from "@/types";

interface Notice { id: string; title: string; content: string; audience: string; category: string; pinned: boolean; publishDate: string; expiryDate: string | null; className?: string | null }

export function AdminNotices() {
  const { data, loading, error, refetch } = useApi<{ items: Notice[] }>("/api/notices");
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", audience: "all", category: "general", classId: "", pinned: false });

  const create = async () => {
    if (!form.title || !form.content) { toast.error("Title and content required."); return; }
    setSaving(true);
    try {
      await apiPost("/api/notices", { ...form, classId: form.audience === "class" ? form.classId : null });
      toast.success("Notice published.");
      setOpen(false); setForm({ title: "", content: "", audience: "all", category: "general", classId: "", pinned: false });
      refetch();
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this notice?")) return;
    try { await apiDelete(`/api/notices?id=${id}`); toast.success("Deleted."); refetch(); }
    catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices"
        subtitle="Publish school-wide announcements."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Notice</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Create Notice</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="mt-1 glass-input" /></div>
                <div><Label>Content</Label><Textarea value={form.content} onChange={(e) => setForm(f => ({ ...f, content: e.target.value }))} className="mt-1 glass-input" rows={4} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Audience</Label><Select value={form.audience} onValueChange={(v) => setForm(f => ({ ...f, audience: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="students">Students</SelectItem><SelectItem value="teachers">Teachers</SelectItem><SelectItem value="parents">Parents</SelectItem><SelectItem value="class">Specific Class</SelectItem></SelectContent>
                  </Select></div>
                  <div><Label>Category</Label><Select value={form.category} onValueChange={(v) => setForm(f => ({ ...f, category: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="general">General</SelectItem><SelectItem value="exam">Exam</SelectItem><SelectItem value="event">Event</SelectItem><SelectItem value="urgent">Urgent</SelectItem><SelectItem value="holiday">Holiday</SelectItem></SelectContent>
                  </Select></div>
                </div>
                {form.audience === "class" && (
                  <div><Label>Class</Label><Select value={form.classId} onValueChange={(v) => setForm(f => ({ ...f, classId: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
                  </Select></div>
                )}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.pinned} onChange={(e) => setForm(f => ({ ...f, pinned: e.target.checked }))} /> <Pin className="h-3.5 w-3.5" /> Pin notice</label>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />} Publish</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading…" rows={4} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? <GlassCard className="bg-amber-50/20 dark:bg-amber-500/3"><EmptyState icon={<Bell className="h-6 w-6" />} title="No notices" description="Create a notice to announce to students and teachers." /></GlassCard> : (
        <div className="space-y-3">
          {data.items.map(n => (
            <GlassCard key={n.id}>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {n.pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                    <h3 className="font-semibold truncate">{n.title}</h3>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-1 text-[11px] text-muted-foreground">
                    <span>{new Date(n.publishDate).toLocaleDateString()}</span>
                    <StatusBadge status={n.category === "urgent" ? "absent" : n.category === "exam" ? "late" : "active"} />
                    <span className="capitalize">{n.audience}</span>
                    {n.className && <span>Class {n.className}</span>}
                  </div>
                </div>
                <button onClick={() => remove(n.id)} className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">{n.content}</p>
            </GlassCard>
          ))}
        </div>
       )}
    </div>
  );
}
