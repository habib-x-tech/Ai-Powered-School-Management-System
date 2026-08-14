"use client";
import { useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Search, Loader2, Users } from "lucide-react";
import { toast } from "sonner";
import type { ClassView, StudentView } from "@/types";

export function AdminStudents() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [classId, setClassId] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "student123",
    admissionNo: "", rollNumber: "01", classId: "", sectionId: "",
    guardianName: "", guardianPhone: "", guardianEmail: "",
    dateOfBirth: "", gender: "male", address: "", bloodGroup: "",
  });

  const url = `/api/students?${classId ? `classId=${classId}&` : ""}${search ? `search=${encodeURIComponent(search)}&` : ""}`;
  const { data, loading, error, refetch } = useApi<{ items: StudentView[]; total: number }>(url);

  const create = async () => {
    if (!form.name || !form.email || !form.admissionNo || !form.classId) {
      toast.error("Name, email, admission number, and class are required.");
      return;
    }
    setSaving(true);
    try {
      await apiPost("/api/students", form);
      toast.success("Student created.");
      setOpen(false);
      setForm({ ...form, name: "", email: "", admissionNo: "", guardianName: "" });
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students"
        subtitle="Manage student admissions, profiles, and enrollments."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-2" /> Add Student</Button></DialogTrigger>
            <DialogContent className="max-w-2xl glass-strong max-h-[90vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Add New Student</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Full Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className="mt-1 glass-input" /></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>Default Password</Label><Input value={form.password} onChange={(e) => setForm(f => ({ ...f, password: e.target.value }))} className="mt-1 glass-input" /></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Admission No. *</Label><Input value={form.admissionNo} onChange={(e) => setForm(f => ({ ...f, admissionNo: e.target.value }))} className="mt-1 glass-input" placeholder="KAM-2025-XXXX" /></div>
                  <div><Label>Roll Number</Label><Input value={form.rollNumber} onChange={(e) => setForm(f => ({ ...f, rollNumber: e.target.value }))} className="mt-1 glass-input" /></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Class *</Label>
                    <Select value={form.classId} onValueChange={(v) => setForm(f => ({ ...f, classId: v, sectionId: "" }))}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Section</Label>
                    <Select value={form.sectionId} onValueChange={(v) => setForm(f => ({ ...f, sectionId: v }))}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="All" /></SelectTrigger>
                      <SelectContent>{classData?.items.find(c => c.id === form.classId)?.sections.map(s => <SelectItem key={s.id} value={s.id}>Section {s.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Guardian Name</Label><Input value={form.guardianName} onChange={(e) => setForm(f => ({ ...f, guardianName: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>Guardian Phone</Label><Input value={form.guardianPhone} onChange={(e) => setForm(f => ({ ...f, guardianPhone: e.target.value }))} className="mt-1 glass-input" /></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>Date of Birth</Label><Input type="date" value={form.dateOfBirth} onChange={(e) => setForm(f => ({ ...f, dateOfBirth: e.target.value }))} className="mt-1 glass-input" /></div>
                  <div><Label>Gender</Label><Select value={form.gender} onValueChange={(v) => setForm(f => ({ ...f, gender: v }))}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="male">Male</SelectItem><SelectItem value="female">Female</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent>
                  </Select></div>
                </div>
                <div><Label>Address</Label><Input value={form.address} onChange={(e) => setForm(f => ({ ...f, address: e.target.value }))} className="mt-1 glass-input" /></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={create} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />} Create Student
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <GlassCard className="bg-sky-50/30 dark:bg-sky-500/5">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">Class Filter</label>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="mt-1 glass-input h-9"><SelectValue placeholder="All classes" /></SelectTrigger>
              <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name} ({c.studentCount})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-muted-foreground">Search</label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, roll, admission…" className="glass-input pl-9 h-9" />
            </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard>
        <SectionTitle title={`${data?.total ?? 0} Students`} action={<Users className="h-4 w-4 text-muted-foreground" />} />
        {loading ? <LoadingState label="Loading…" rows={4} /> :
         error ? <EmptyState title="Failed to load" description={error} /> :
         !data || data.items.length === 0 ? <EmptyState title="No students found" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground font-semibold border-b border-border/60">
                <th className="py-2.5 px-2">Roll</th><th className="px-2">Name</th><th className="px-2">Class</th><th className="px-2">Admission</th><th className="px-2">Guardian</th><th className="px-2">Contact</th>
              </tr></thead>
              <tbody>
                {data.items.map((s, i) => (
                  <tr key={s.id} className={`border-b border-border/30 hover:bg-indigo-500/8 dark:hover:bg-indigo-500/10 transition-colors ${i % 2 === 1 ? "bg-muted/30 dark:bg-white/3" : ""}`}>
                    <td className="py-2.5 px-2 font-mono text-xs">{s.rollNumber}</td>
                    <td className="px-2 font-medium">{s.profile.name}</td>
                    <td className="px-2 text-xs">{s.className}{s.sectionName ? `/${s.sectionName}` : ""}</td>
                    <td className="px-2 font-mono text-xs">{s.admissionNo}</td>
                    <td className="px-2 text-xs">{s.guardianName ?? "—"}</td>
                    <td className="px-2 text-xs text-muted-foreground">{s.guardianPhone ?? s.profile.phone ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
         )}
      </GlassCard>
    </div>
  );
}
