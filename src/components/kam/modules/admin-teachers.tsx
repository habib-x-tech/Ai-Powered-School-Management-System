"use client";
import { useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Loader2, Mail, Phone, Award } from "lucide-react";
import { toast } from "sonner";

interface TeacherView { id: string; employeeNo: string; designation: string | null; qualifications: string | null; joiningDate: string | null; profile: { id: string; email: string; name: string; phone: string | null; photo: string | null; status: string }; classTeacherOfId: string | null; classTeacherOfName: string | null }

export function AdminTeachers() {
  const { data, loading, error, refetch } = useApi<{ items: TeacherView[] }>("/api/teachers");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "teacher123", employeeNo: "", designation: "", qualifications: "" });

  const create = async () => {
    if (!form.name || !form.email || !form.employeeNo) { toast.error("Name, email, and employee number are required."); return; }
    setSaving(true);
    try {
      await apiPost("/api/teachers", form);
      toast.success("Teacher created.");
      setOpen(false);
      setForm({ name: "", email: "", phone: "", password: "teacher123", employeeNo: "", designation: "", qualifications: "" });
      refetch();
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teachers"
        subtitle="Manage faculty profiles, designations, and assignments."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> Add Teacher</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Add New Teacher</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div><Label>Full Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1 glass-input" /></div>
                <div><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className="mt-1 glass-input" /></div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>Employee No. *</Label><Input value={form.employeeNo} onChange={(e) => setForm(f => ({ ...f, employeeNo: e.target.value }))} className="mt-1 glass-input" placeholder="T-1006" /></div>
                </div>
                <div><Label>Designation</Label><Input value={form.designation} onChange={(e) => setForm(f => ({ ...f, designation: e.target.value }))} className="mt-1 glass-input" placeholder="Asst. Teacher" /></div>
                <div><Label>Qualifications</Label><Input value={form.qualifications} onChange={(e) => setForm(f => ({ ...f, qualifications: e.target.value }))} className="mt-1 glass-input" placeholder="M.A., B.Ed." /></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />} Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading teachers…" rows={4} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? <GlassCard><EmptyState title="No teachers" /></GlassCard> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.items.map(t => {
            const initials = t.profile.name.split(" ").map(w => w[0]).slice(0, 2).join("");
            return (
              <GlassCard key={t.id}>
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold shrink-0">{initials}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{t.profile.name}</p>
                    <p className="text-xs text-muted-foreground">{t.employeeNo} • {t.designation ?? "Teacher"}</p>
                    <div className="mt-1"><StatusBadge status={t.profile.status} /></div>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-1 mt-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> <span className="truncate">{t.profile.email}</span></span>
                  {t.profile.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {t.profile.phone}</span>}
                  {t.classTeacherOfName && <span className="flex items-center gap-1"><Award className="h-3 w-3" /> Class teacher: {t.classTeacherOfName}</span>}
                </div>
              </GlassCard>
            );
          })}
        </div>
       )}
    </div>
  );
}
