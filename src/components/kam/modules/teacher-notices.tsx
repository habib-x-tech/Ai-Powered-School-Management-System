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
import { Plus, Trash2, Pin, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { ClassView } from "@/types";

interface Notice {
  id: string; title: string; content: string; audience: string; category: string;
  pinned: boolean; publishDate: string; expiryDate: string | null; className?: string | null;
}

export function TeacherNotices() {
  const { data, loading, error, refetch } = useApi<{ items: Notice[] }>("/api/notices");
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState("all");
  const [category, setCategory] = useState("general");
  const [classId, setClassId] = useState("");
  const [pinned, setPinned] = useState(false);

  const create = async () => {
    if (!title || !content) { toast.error("Title and content are required."); return; }
    setSaving(true);
    try {
      await apiPost("/api/notices", {
        title, content, audience, category,
        classId: audience === "class" ? classId : null, pinned,
      });
      toast.success("Notice published.");
      setOpen(false); setTitle(""); setContent(""); setPinned(false); setClassId("");
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this notice?")) return;
    try {
      await apiDelete(`/api/notices?id=${id}`);
      toast.success("Notice deleted.");
      refetch();
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices"
        subtitle="Publish announcements to students and teachers."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Notice</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Create Notice</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 glass-input" placeholder="e.g. Annual Sports Day" />
                </div>
                <div>
                  <Label>Content</Label>
                  <Textarea value={content} onChange={(e) => setContent(e.target.value)} className="mt-1 glass-input" rows={4} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Audience</Label>
                    <Select value={audience} onValueChange={setAudience}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="students">Students</SelectItem>
                        <SelectItem value="teachers">Teachers</SelectItem>
                        <SelectItem value="parents">Parents</SelectItem>
                        <SelectItem value="class">Specific Class</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Category</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="exam">Exam</SelectItem>
                        <SelectItem value="event">Event</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                        <SelectItem value="holiday">Holiday</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {audience === "class" && (
                  <div>
                    <Label>Class</Label>
                    <Select value={classId} onValueChange={setClassId}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="rounded" />
                  <Pin className="h-3.5 w-3.5" /> Pin this notice
                </label>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Publish
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading notices…" rows={3} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? (
        <GlassCard><EmptyState title="No notices" /></GlassCard>
       ) : (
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
                <button onClick={() => remove(n.id)} className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{n.content}</p>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
