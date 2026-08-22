"use client";
import { useState, useRef } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, SectionTitle, StatusBadge } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Search, Loader2, Users, Camera, Upload, CheckCircle2, XCircle, ScanFace } from "lucide-react";
import { toast } from "sonner";
import type { ClassView, StudentView } from "@/types";

export function AdminStudents() {
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const [classId, setClassId] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Face enrollment state
  const [faceOpen, setFaceOpen] = useState(false);
  const [faceStudent, setFaceStudent] = useState<StudentView | null>(null);
  const [faceImage, setFaceImage] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // ---- Face Enrollment Functions ----
  const openFaceEnroll = (student: StudentView) => {
    setFaceStudent(student);
    setFaceImage(null);
    setFaceOpen(true);
  };

  const handlePhotoSelect = (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please select an image file (JPG, PNG)."); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("Image too large. Max 10MB."); return; }
    const reader = new FileReader();
    reader.onload = () => setFaceImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const enrollFace = async () => {
    if (!faceStudent || !faceImage) { toast.error("Please select a photo first."); return; }
    setEnrolling(true);
    try {
      const res = await apiPost("/api/face", {
        action: "enroll",
        studentId: faceStudent.id,
        imageData: faceImage,
      });
      toast.success(`Face enrolled for ${faceStudent.profile.name}! ${res.embeddingDim ? `(${res.embeddingDim}-dim embedding generated)` : ""}`);
      setFaceOpen(false);
      setFaceImage(null);
      setFaceStudent(null);
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setEnrolling(false);
    }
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
                <th className="py-2.5 px-2">Roll</th><th className="px-2">Name</th><th className="px-2">Class</th><th className="px-2">Admission</th><th className="px-2">Guardian</th><th className="px-2">Contact</th><th className="px-2 text-center">Face</th>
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
                    <td className="px-2 text-center">
                      {s.faceEnrolled ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          <button
                            onClick={() => openFaceEnroll(s)}
                            className="text-[10px] text-primary hover:underline"
                          >Re-enroll</button>
                        </div>
                      ) : (
                        <button
                          onClick={() => openFaceEnroll(s)}
                          className="inline-flex items-center gap-1 rounded-lg bg-primary/10 text-primary px-2.5 py-1 text-[10px] font-medium hover:bg-primary/20 transition-colors"
                        >
                          <ScanFace className="h-3 w-3" /> Enroll
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
         )}
      </GlassCard>

      {/* Face Enrollment Dialog */}
      <Dialog open={faceOpen} onOpenChange={setFaceOpen}>
        <DialogContent className="glass-strong max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanFace className="h-5 w-5 text-primary" />
              Face Enrollment — {faceStudent?.profile.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-xs text-muted-foreground bg-primary/5 border border-primary/15 rounded-lg p-3">
              Upload a clear front-facing photo of the student. The system will:
              <ol className="mt-2 space-y-1 list-decimal list-inside">
                <li>Detect the face in the image</li>
                <li>Generate a unique 128-dim face embedding</li>
                <li>Store it for attendance matching</li>
              </ol>
              <p className="mt-2 text-amber-600 dark:text-amber-400">⚠ Photo must contain exactly ONE face.</p>
            </div>

            {/* Photo upload area */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handlePhotoSelect(f); }}
            />

            {faceImage ? (
              <div className="relative">
                {}
                <img src={faceImage} alt="Student photo" className="w-full max-h-64 object-contain rounded-xl border border-border/40" />
                <button
                  onClick={() => setFaceImage(null)}
                  className="absolute top-2 right-2 rounded-lg bg-black/60 text-white p-1.5 hover:bg-black/80"
                >
                  <XCircle className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border/60 rounded-xl p-8 text-center cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <Camera className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm font-medium">Click to upload student photo</p>
                <p className="text-[11px] text-muted-foreground mt-1">JPG, PNG, WebP — Max 10MB</p>
              </div>
            )}

            {/* Student info */}
            {faceStudent && (
              <div className="glass-soft rounded-xl p-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold text-sm">
                    {faceStudent.profile.name.split(" ").map(w => w[0]).slice(0, 2).join("")}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{faceStudent.profile.name}</p>
                    <p className="text-[11px] text-muted-foreground">Roll {faceStudent.rollNumber} • {faceStudent.admissionNo}</p>
                  </div>
                  {faceStudent.faceEnrolled && (
                    <span className="ml-auto text-[10px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Already enrolled
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFaceOpen(false)}>Cancel</Button>
            <Button onClick={enrollFace} disabled={!faceImage || enrolling}>
              {enrolling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ScanFace className="h-4 w-4 mr-2" />}
              {enrolling ? "Processing..." : "Enroll Face"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
