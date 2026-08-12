"use client";
import { useState, useRef } from "react";
import { useApi, apiPost, apiPatch, apiUpload } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Upload, Loader2, FileText, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Save, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import type { ExamView } from "@/types";

interface AnswerSheet {
  id: string; examId: string; examName: string; className: string;
  teacherName: string; fileUrl: string; fileName: string; fileType: string;
  pageCount: number; status: string; totalMarks: number | null; remarks: string | null;
  submittedAt: string; evaluatedAt: string | null;
}

export function TeacherAnswerSheets() {
  const { data: examData } = useApi<{ items: ExamView[] }>("/api/exams");
  const { data, loading, error, refetch } = useApi<{ items: AnswerSheet[] }>("/api/answer-sheets");
  const [open, setOpen] = useState(false);
  const [viewSheet, setViewSheet] = useState<AnswerSheet | null>(null);
  const [saving, setSaving] = useState(false);

  const [examId, setExamId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const upload = async () => {
    if (!examId || !file) { toast.error("Select exam and file."); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "answer-sheets");
      const upRes = await apiUpload("/api/upload", fd);
      await apiPost("/api/answer-sheets", {
        examId,
        fileUrl: upRes.url,
        fileName: upRes.fileName,
        fileType: upRes.fileType,
        pageCount: 1,
      });
      toast.success("Answer sheet uploaded.");
      setOpen(false); setFile(null); setExamId("");
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  };

  if (viewSheet) return <AnswerSheetViewer sheet={viewSheet} onBack={() => { setViewSheet(null); refetch(); }} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Answer Sheets"
        subtitle="Upload, review, and evaluate student answer sheets."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Upload className="h-4 w-4 mr-2" /> Upload</Button></DialogTrigger>
            <DialogContent className="glass-strong">
              <DialogHeader><DialogTitle>Upload Answer Sheet</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <label className="text-xs text-muted-foreground">Exam</label>
                  <Select value={examId} onValueChange={setExamId}>
                    <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select exam" /></SelectTrigger>
                    <SelectContent>{examData?.items.map(e => <SelectItem key={e.id} value={e.id}>{e.name} (Class {e.className})</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">File (PDF or image)</label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 border-2 border-dashed border-border/60 rounded-xl p-6 text-center cursor-pointer hover:bg-card/40"
                  >
                    {file ? <p className="text-sm font-medium">{file.name}</p> : <p className="text-xs text-muted-foreground">Click to select file</p>}
                    <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={upload} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />} Upload
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading answer sheets…" rows={3} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? (
        <GlassCard><EmptyState title="No answer sheets uploaded yet" /></GlassCard>
       ) : (
        <div className="space-y-3">
          {data.items.map(s => (
            <GlassCard key={s.id}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="rounded-xl bg-primary/15 text-primary p-2 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{s.fileName}</p>
                    <p className="text-xs text-muted-foreground">{s.examName} • Class {s.className} • Uploaded {new Date(s.submittedAt).toLocaleDateString()}</p>
                    {s.totalMarks !== null && <p className="text-xs text-emerald-500 mt-0.5">Total: {s.totalMarks} marks</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={s.status} />
                  <Button size="sm" onClick={() => setViewSheet(s)}>Review</Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

function AnswerSheetViewer({ sheet, onBack }: { sheet: AnswerSheet; onBack: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const [marks, setMarks] = useState<string>(sheet.totalMarks?.toString() ?? "");
  const [remarks, setRemarks] = useState<string>(sheet.remarks ?? "");
  const [saving, setSaving] = useState(false);

  const save = async (status: "in-review" | "evaluated") => {
    setSaving(true);
    try {
      await apiPatch("/api/answer-sheets", {
        id: sheet.id, status,
        totalMarks: marks ? Number(marks) : undefined,
        remarks,
      });
      toast.success(status === "evaluated" ? "Answer sheet evaluated." : "Progress saved.");
      if (status === "evaluated") onBack();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={sheet.fileName}
        subtitle={`${sheet.examName} • Class ${sheet.className}`}
        action={<Button variant="outline" onClick={onBack}>← Back</Button>}
      />

      <div className="grid lg:grid-cols-3 gap-4">
        <GlassCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}><ZoomOut className="h-4 w-4" /></Button>
              <span className="text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
              <Button size="sm" variant="ghost" onClick={() => setZoom(z => Math.min(3, z + 0.1))}><ZoomIn className="h-4 w-4" /></Button>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="text-xs">Page {page} / {sheet.pageCount}</span>
              <Button size="sm" variant="ghost" onClick={() => setPage(p => Math.min(sheet.pageCount, p + 1))} disabled={page === sheet.pageCount}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
          <div className="overflow-auto rounded-xl bg-muted/30 p-4 max-h-[70vh] flex items-center justify-center">
            {sheet.fileType === "pdf" ? (
              <iframe src={sheet.fileUrl} className="w-full h-[60vh] rounded-lg" title="Answer sheet" />
            ) : (
              <img src={sheet.fileUrl} alt={sheet.fileName} style={{ transform: `scale(${zoom})`, transition: "transform 0.2s" }} className="max-w-full rounded-lg" />
            )}
          </div>
        </GlassCard>

        <GlassCard>
          <SectionTitle title="Evaluation" />
          <div className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground">Total Marks</label>
              <input
                type="number"
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                placeholder="Enter marks awarded"
                className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Remarks</label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Feedback, observations, areas of improvement…"
                rows={5}
                className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <StatusBadge status={sheet.status} />
            <div className="flex flex-col gap-2 mt-3">
              <Button onClick={() => save("in-review")} variant="outline" disabled={saving}>
                <Save className="h-4 w-4 mr-2" /> Save Draft
              </Button>
              <Button onClick={() => save("evaluated")} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                Submit Final Evaluation
              </Button>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
