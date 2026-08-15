"use client";
import { useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Loader2, Calendar, CalendarDays } from "lucide-react";
import { toast } from "sonner";

interface Session { id: string; name: string; startDate: string; endDate: string; isActive: boolean }

export function AdminSessions() {
  const { data, loading, error, refetch } = useApi<{ items: Session[] }>("/api/sessions");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", startDate: "", endDate: "", isActive: true });

  const create = async () => {
    if (!form.name || !form.startDate || !form.endDate) { toast.error("All fields required."); return; }
    setSaving(true);
    try {
      await apiPost("/api/sessions", form);
      toast.success("Session created.");
      setOpen(false); setForm({ name: "", startDate: "", endDate: "", isActive: true });
      refetch();
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Sessions"
        subtitle="Manage academic years and active session."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> New Session</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Create Academic Session</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div><Label>Session Name</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1 glass-input" placeholder="2026-2027" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm(f => ({ ...f, startDate: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm(f => ({ ...f, endDate: e.target.value }))} className="mt-1 glass-input" /></div>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm(f => ({ ...f, isActive: e.target.checked }))} /> Set as active session</label>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />} Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading sessions…" /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? <GlassCard className="bg-amber-50/20 dark:bg-amber-500/3"><EmptyState icon={<CalendarDays className="h-6 w-6" />} title="No sessions" description="Create an academic session to get started." /></GlassCard> : (
        <div className="space-y-3">
          {data.items.map(s => (
            <GlassCard key={s.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-primary/15 text-primary p-2"><Calendar className="h-5 w-5" /></div>
                  <div>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{new Date(s.startDate).toLocaleDateString()} — {new Date(s.endDate).toLocaleDateString()}</p>
                  </div>
                </div>
                <StatusBadge status={s.isActive ? "active" : "draft"} />
              </div>
            </GlassCard>
          ))}
        </div>
       )}
    </div>
  );
}
