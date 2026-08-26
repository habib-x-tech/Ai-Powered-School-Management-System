"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { useApi, apiPost, apiPatch, apiDelete, apiUpload } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle, StatCard } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import {
  Upload, Loader2, FileText, ZoomIn, ZoomOut, RotateCw, ExternalLink,
  ChevronLeft, ChevronRight, Save, CheckCircle2, Search, Trash2,
  ClipboardCheck, Clock, Award, UserCheck, AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import type { ExamView, SubjectView } from "@/types";

interface AnswerSheet {
  id: string;
  examId: string;
  examName: string;
  classId: string;
  className: string;
  studentId: string | null;
  studentName: string;
  rollNumber: string | null;
  sectionName: string | null;
  teacherName: string;
  subjectId: string | null;
  subjectName: string | null;
  fileUrl: string;
  fileName: string;
  fileType: string;
  pageCount: number;
  status: "pending" | "in-review" | "evaluated";
  totalMarks: number | null;
  remarks: string | null;
  submittedAt: string;
  evaluatedAt: string | null;
}

interface StudentOption {
  id: string;
  rollNumber: string;
  profile: { name: string };
  section?: { name: string } | null;
}

export function TeacherAnswerSheets() {
  const { data: examData } = useApi<{ items: ExamView[] }>("/api/exams");
  const { data: subjectData } = useApi<{ items: SubjectView[] }>("/api/subjects");
  const { data, loading, error, refetch } = useApi<{ items: AnswerSheet[] }>("/api/answer-sheets");

  const [open, setOpen] = useState(false);
  const [viewSheet, setViewSheet] = useState<AnswerSheet | null>(null);
  const [saving, setSaving] = useState(false);

  // Upload Form State
  const [examId, setExamId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter & Search State
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [examFilter, setExamFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Get selected exam details
  const selectedExam = examData?.items.find(e => e.id === examId);

  // Load students for the selected exam's class
  const { data: studentsData } = useApi<{ items: StudentOption[] }>(
    selectedExam?.classId ? `/api/students?classId=${selectedExam.classId}` : null
  );

  const upload = async () => {
    if (!examId || !file) {
      toast.error("Please select an exam and attach an answer sheet file.");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "answer-sheets");
      const upRes = (await apiUpload("/api/upload", fd)) as { url: string; fileName: string; fileType: string };

      await apiPost("/api/answer-sheets", {
        examId,
        studentId: (studentId && studentId !== "unassigned") ? studentId : null,
        fileUrl: upRes.url,
        fileName: upRes.fileName,
        fileType: upRes.fileType,
        pageCount: 1,
      });

      toast.success("Answer sheet uploaded successfully!");
      setOpen(false);
      setFile(null);
      setExamId("");
      setStudentId("");
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const deleteSheet = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this answer sheet?")) return;
    try {
      await apiDelete(`/api/answer-sheets?id=${id}`);
      toast.success("Answer sheet deleted.");
      refetch();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  // Filtered sheets
  const filteredSheets = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter(s => {
      const matchStatus = statusFilter === "all" || s.status === statusFilter;
      const matchExam = examFilter === "all" || s.examId === examFilter;
      const query = searchQuery.toLowerCase().trim();
      const matchSearch = !query ||
        s.fileName.toLowerCase().includes(query) ||
        s.studentName.toLowerCase().includes(query) ||
        s.examName.toLowerCase().includes(query) ||
        (s.rollNumber && s.rollNumber.includes(query));
      return matchStatus && matchExam && matchSearch;
    });
  }, [data, statusFilter, examFilter, searchQuery]);

  const counts = useMemo(() => {
    const items = data?.items || [];
    return {
      total: items.length,
      pending: items.filter(s => s.status === "pending").length,
      inReview: items.filter(s => s.status === "in-review").length,
      evaluated: items.filter(s => s.status === "evaluated").length,
    };
  }, [data]);

  if (viewSheet) {
    return (
      <AnswerSheetViewer
        sheet={viewSheet}
        subjects={subjectData?.items || []}
        onBack={() => {
          setViewSheet(null);
          refetch();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Answer Sheet Checking"
        subtitle="Review, grade, and evaluate student written exam papers with direct marks synchronization."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground shadow-md">
                <Upload className="h-4 w-4 mr-2" /> Upload Answer Sheet
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-strong sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Upload Student Answer Sheet</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Select Exam *</label>
                  <Select value={examId} onValueChange={(val) => { setExamId(val); setStudentId(""); }}>
                    <SelectTrigger className="mt-1 glass-input">
                      <SelectValue placeholder="Choose exam" />
                    </SelectTrigger>
                    <SelectContent>
                      {examData?.items.map(e => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.name} (Class {e.className})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {examId && (
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">
                      Assign to Student (Optional)
                    </label>
                    <Select value={studentId} onValueChange={setStudentId}>
                      <SelectTrigger className="mt-1 glass-input">
                        <SelectValue placeholder="Choose student (or leave anonymous)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Anonymous / Unassigned</SelectItem>
                        {studentsData?.items?.map(st => (
                          <SelectItem key={st.id} value={st.id}>
                            Roll {st.rollNumber} — {st.profile.name} {st.section ? `(Sec ${st.section.name})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div>
                  <label className="text-xs font-medium text-muted-foreground">Attach File (PDF or Image) *</label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 border-2 border-dashed border-border/60 hover:border-primary/50 rounded-2xl p-6 text-center cursor-pointer hover:bg-card/40 transition-all"
                  >
                    {file ? (
                      <div className="flex items-center justify-center gap-2 text-primary font-medium text-sm">
                        <FileText className="h-5 w-5" />
                        <span className="truncate max-w-[200px]">{file.name}</span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
                        <p className="text-xs font-medium">Click to select answer sheet file</p>
                        <p className="text-[11px] text-muted-foreground">PNG, JPG, PDF up to 25 MB</p>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setFile(f);
                      }}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={upload} disabled={saving || !examId || !file}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                  Upload Sheet
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Summary KPI Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Sheets" value={counts.total} icon={<FileText className="h-4 w-4" />} accent="info" />
        <StatCard label="Pending" value={counts.pending} icon={<Clock className="h-4 w-4" />} accent="warning" />
        <StatCard label="In-Review" value={counts.inReview} icon={<ClipboardCheck className="h-4 w-4" />} accent="default" />
        <StatCard label="Evaluated" value={counts.evaluated} icon={<Award className="h-4 w-4" />} accent="success" />
      </div>

      {/* Filters & Search Toolbar */}
      <GlassCard className="p-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by student, file or roll..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs glass-input rounded-xl h-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Status tabs */}
            <div className="flex bg-muted/40 p-1 rounded-xl gap-1">
              {(["all", "pending", "in-review", "evaluated"] as const).map(st => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-lg capitalize transition-all ${
                    statusFilter === st ? "bg-card shadow-sm text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {st.replace("-", " ")}
                </button>
              ))}
            </div>

            {/* Exam dropdown filter */}
            <Select value={examFilter} onValueChange={setExamFilter}>
              <SelectTrigger className="glass-input h-9 text-xs w-[180px]">
                <SelectValue placeholder="All exams" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Exams</SelectItem>
                {examData?.items.map(e => (
                  <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </GlassCard>

      {/* Answer Sheets Grid */}
      {loading ? (
        <LoadingState label="Loading answer sheets…" rows={3} />
      ) : error ? (
        <EmptyState title="Failed to load answer sheets" description={error} />
      ) : filteredSheets.length === 0 ? (
        <GlassCard>
          <EmptyState
            title="No answer sheets found"
            description="Upload an answer sheet to begin checking and evaluating student papers."
          />
        </GlassCard>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSheets.map(s => (
            <GlassCard
              key={s.id}
              className="group hover:border-primary/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm truncate max-w-[160px]" title={s.fileName}>
                        {s.fileName}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{s.examName} • Class {s.className}</p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                <div className="mt-3 p-2.5 rounded-xl glass-soft text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5" /> Student:
                    </span>
                    <span className="font-medium text-foreground truncate max-w-[140px]">
                      {s.studentName} {s.rollNumber ? `(Roll ${s.rollNumber})` : ""}
                    </span>
                  </div>
                  {s.subjectName && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Subject:</span>
                      <span className="font-medium text-foreground">{s.subjectName}</span>
                    </div>
                  )}
                  {s.totalMarks !== null && (
                    <div className="flex items-center justify-between pt-1 border-t border-border/40">
                      <span className="text-muted-foreground">Score Awarded:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {s.totalMarks} Marks
                      </span>
                    </div>
                  )}
                </div>

                {s.remarks && (
                  <p className="mt-2 text-[11px] text-muted-foreground line-clamp-2 italic">
                    "{s.remarks}"
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between gap-2">
                <span className="text-[10px] text-muted-foreground">
                  {new Date(s.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-rose-500 hover:bg-rose-500/10 hover:text-rose-600"
                    onClick={(e) => deleteSheet(s.id, e)}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    className="h-8 text-xs bg-primary text-primary-foreground"
                    onClick={() => setViewSheet(s)}
                  >
                    {s.status === "evaluated" ? "View Evaluation" : "Check Paper"}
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

// -------------------------------------------------------------
// Interactive Evaluation Workspace (AnswerSheetViewer)
// -------------------------------------------------------------
function AnswerSheetViewer({
  sheet,
  subjects,
  onBack,
}: {
  sheet: AnswerSheet;
  subjects: SubjectView[];
  onBack: () => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [activeTab, setActiveTab] = useState<"answer" | "question">("answer");
  const [questionPaperUrl, setQuestionPaperUrl] = useState<string | null>(null);
  const [marks, setMarks] = useState<string>(sheet.totalMarks !== null ? sheet.totalMarks.toString() : "");
  const [maxMarks, setMaxMarks] = useState<string>("100");
  const [subjectId, setSubjectId] = useState<string>(sheet.subjectId || (subjects[0]?.id || ""));
  const [remarks, setRemarks] = useState<string>(sheet.remarks ?? "");
  const [saving, setSaving] = useState(false);
  const qpInputRef = useRef<HTMLInputElement>(null);

  // Grade calculation preview
  const numMarks = parseFloat(marks);
  const numMax = parseFloat(maxMarks) || 100;
  const percentage = !isNaN(numMarks) && numMax > 0 ? Math.round((numMarks / numMax) * 100) : null;
  const grade = percentage !== null
    ? (percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B+" : percentage >= 60 ? "B" : percentage >= 50 ? "C" : percentage >= 40 ? "D" : "F")
    : null;

  const handleQpUpload = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "question-papers");
      const res = (await apiUpload("/api/upload", fd)) as { url?: string };
      if (res.url) {
        setQuestionPaperUrl(res.url);
        setActiveTab("question");
        toast.success("Question paper attached for reference!");
      }
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const save = async (status: "in-review" | "evaluated") => {
    if (status === "evaluated" && (marks === "" || isNaN(Number(marks)))) {
      toast.error("Please enter valid marks before final evaluation.");
      return;
    }

    setSaving(true);
    try {
      await apiPatch("/api/answer-sheets", {
        id: sheet.id,
        status,
        totalMarks: marks ? Number(marks) : undefined,
        maxMarks: Number(maxMarks) || 100,
        subjectId: subjectId || undefined,
        remarks: remarks || undefined,
      });

      toast.success(
        status === "evaluated"
          ? `Paper evaluated! ${marks}/${maxMarks} marks synchronized with student results.`
          : "Draft evaluation saved."
      );
      if (status === "evaluated") {
        onBack();
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={sheet.fileName}
        subtitle={`${sheet.examName} • Class ${sheet.className} • ${sheet.studentName}`}
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onBack}>
              ← Back to List
            </Button>
          </div>
        }
      />

      <div className="grid lg:grid-cols-3 gap-4 items-start">
        {/* Left Side: Paper Document Viewer */}
        <GlassCard className="lg:col-span-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-border/40">
            {/* View Switcher: Answer Sheet vs Question Paper */}
            <div className="flex bg-muted/40 p-1 rounded-xl gap-1">
              <button
                onClick={() => setActiveTab("answer")}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                  activeTab === "answer" ? "bg-card shadow-sm text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                📄 Student Answer Sheet
              </button>
              <button
                onClick={() => {
                  if (!questionPaperUrl) {
                    qpInputRef.current?.click();
                  } else {
                    setActiveTab("question");
                  }
                }}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                  activeTab === "question" ? "bg-card shadow-sm text-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                ❓ {questionPaperUrl ? "Question Paper / Key" : "+ Attach Question Paper"}
              </button>
              <input
                ref={qpInputRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleQpUpload(f);
                }}
              />
            </div>

            {/* Zoom & Rotate Controls */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-xl">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0"
                  onClick={() => setZoom(z => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                  title="Zoom Out"
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-xs w-10 text-center font-mono font-medium">
                  {Math.round(zoom * 100)}%
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0"
                  onClick={() => setZoom(z => Math.min(3, Number((z + 0.15).toFixed(2))))}
                  title="Zoom In"
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>

              {sheet.fileType !== "pdf" && activeTab === "answer" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs"
                  onClick={() => setRotation(r => (r + 90) % 360)}
                >
                  <RotateCw className="h-3.5 w-3.5 mr-1" /> Rotate
                </Button>
              )}

              <a
                href={activeTab === "answer" ? sheet.fileUrl : (questionPaperUrl || "#")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline px-2.5 py-1.5 rounded-lg border border-border/40 hover:bg-card"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Full View
              </a>
            </div>
          </div>

          {/* Document Content Canvas */}
          <div className="overflow-auto rounded-2xl bg-black/5 dark:bg-black/40 border border-border/40 p-4 max-h-[75vh] flex items-center justify-center min-h-[420px]">
            {activeTab === "question" ? (
              questionPaperUrl ? (
                questionPaperUrl.endsWith(".pdf") ? (
                  <iframe src={questionPaperUrl} className="w-full h-[70vh] rounded-xl border border-border/30 bg-white" title="Question Paper" />
                ) : (
                  <div className="relative inline-block" style={{ transform: `scale(${zoom})` }}>
                    <img src={questionPaperUrl} alt="Question paper reference" className="max-w-full rounded-xl shadow-lg object-contain" />
                  </div>
                )
              ) : (
                <div className="text-center p-8">
                  <FileText className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm font-medium">No Question Paper attached yet</p>
                  <Button size="sm" className="mt-3" onClick={() => qpInputRef.current?.click()}>
                    Upload Question Paper PDF / Photo
                  </Button>
                </div>
              )
            ) : sheet.fileType === "pdf" ? (
              <iframe
                src={sheet.fileUrl}
                className="w-full h-[70vh] rounded-xl border border-border/30 bg-white"
                title="Answer Sheet Document"
              />
            ) : (
              <div className="relative inline-block transition-transform duration-200" style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}>
                <img
                  src={sheet.fileUrl}
                  alt={sheet.fileName}
                  className="max-w-full rounded-xl shadow-lg object-contain select-none"
                />
              </div>
            )}
          </div>
        </GlassCard>

        {/* Right Side: Evaluation Workspace */}
        <div className="space-y-4">
          <GlassCard className="p-5">
            <SectionTitle title="Student Details" />
            <div className="p-3 rounded-xl glass-soft space-y-1.5 text-xs mb-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Student Name:</span>
                <span className="font-semibold text-foreground">{sheet.studentName}</span>
              </div>
              {sheet.rollNumber && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Roll Number:</span>
                  <span className="font-mono">{sheet.rollNumber}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Class & Section:</span>
                <span>Class {sheet.className} {sheet.sectionName ? `(${sheet.sectionName})` : ""}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Current Status:</span>
                <StatusBadge status={sheet.status} />
              </div>
            </div>

            <SectionTitle title="Marks & Subject" />
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Subject *</label>
                <Select value={subjectId} onValueChange={setSubjectId}>
                  <SelectTrigger className="mt-1 glass-input h-9 text-xs">
                    <SelectValue placeholder="Select Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Marks Obtained *</label>
                  <input
                    type="number"
                    value={marks}
                    onChange={(e) => setMarks(e.target.value)}
                    placeholder="e.g. 85"
                    className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm font-semibold h-9"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Max Marks</label>
                  <input
                    type="number"
                    value={maxMarks}
                    onChange={(e) => setMaxMarks(e.target.value)}
                    placeholder="100"
                    className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-sm h-9"
                  />
                </div>
              </div>

              {percentage !== null && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between text-xs">
                  <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                    Calculated Score:
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {percentage}% • Grade: {grade}
                  </span>
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-muted-foreground">
                  Teacher Remarks & Feedback
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Well structured answer; neat handwriting; review question 3 formula..."
                  rows={4}
                  className="mt-1 w-full glass-input rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <Button
                  onClick={() => save("in-review")}
                  variant="outline"
                  disabled={saving}
                  className="w-full text-xs h-9"
                >
                  <Save className="h-3.5 w-3.5 mr-1.5" /> Save as Draft
                </Button>
                <Button
                  onClick={() => save("evaluated")}
                  disabled={saving || marks === ""}
                  className="w-full text-xs h-9 bg-emerald-600 hover:bg-emerald-700 text-white shadow-md font-semibold"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mr-1.5" />
                  )}
                  Submit Final Evaluation
                </Button>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
