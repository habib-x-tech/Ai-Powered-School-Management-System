"use client";
import { useState } from "react";
import { useApi, apiPost, apiDelete } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle, ErrorState } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Send, Loader2, BarChart3, Award, Clock } from "lucide-react";
import { toast } from "sonner";
import type { ClassView, SubjectView } from "@/types";

interface QuizListItem {
  id: string; title: string; description: string | null; subjectName: string | null;
  className: string | null; duration: number; startTime: string; endTime: string;
  totalMarks: number; negativeMark: number; status: string; questionCount: number; attempts: number;
}

export function TeacherQuizzes() {
  const { data, loading, error, refetch } = useApi<{ items: QuizListItem[] }>("/api/quizzes");
  const { data: classData } = useApi<{ items: ClassView[] }>("/api/classes");
  const { data: subjectData } = useApi<{ items: SubjectView[] }>("/api/subjects");
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [duration, setDuration] = useState("30");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 16));
  const [endDate, setEndDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16));
  const [questions, setQuestions] = useState<{ type: string; text: string; marks: number; options: { text: string; isCorrect: boolean }[] }[]>([]);
  const [saving, setSaving] = useState(false);

  const addQuestion = () => setQuestions(qs => [...qs, { type: "mcq", text: "", marks: 2, options: [{ text: "", isCorrect: false }, { text: "", isCorrect: false }, { text: "", isCorrect: false }, { text: "", isCorrect: false }] }]);

  const save = async (publish: boolean) => {
    if (!title || !classId || questions.length === 0) {
      toast.error("Title, class, and at least one question are required.");
      return;
    }
    setSaving(true);
    try {
      const totalMarks = questions.reduce((s, q) => s + q.marks, 0);
      await apiPost("/api/quizzes", {
        title, description,
        subjectId: subjectId || null,
        classId, duration: Number(duration),
        startTime: new Date(startDate).toISOString(),
        endTime: new Date(endDate).toISOString(),
        totalMarks, negativeMark: 0,
        status: publish ? "published" : "draft",
        questions,
      });
      toast.success(publish ? "Quiz published!" : "Quiz saved as draft.");
      setOpen(false);
      setTitle(""); setDescription(""); setQuestions([]); setSubjectId("");
      refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const publish = async (id: string) => {
    try {
      await apiPost("/api/quizzes", { id, action: "publish" });
      toast.success("Quiz published.");
      refetch();
    } catch (e) { toast.error((e as Error).message); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this quiz? This cannot be undone.")) return;
    try {
      await apiDelete(`/api/quizzes?id=${id}`);
      toast.success("Quiz deleted.");
      refetch();
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quizzes"
        subtitle="Create, publish, and analyze quizzes for your classes."
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> New Quiz</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl glass-strong max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Quiz</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label>Quiz Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 glass-input" placeholder="e.g. Algebra Basics — Quick Test" />
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 glass-input" rows={2} />
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <Label>Class</Label>
                    <Select value={classId} onValueChange={setClassId}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{classData?.items.map(c => <SelectItem key={c.id} value={c.id}>Class {c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Subject</Label>
                    <Select value={subjectId} onValueChange={setSubjectId}>
                      <SelectTrigger className="mt-1 glass-input"><SelectValue placeholder="Optional" /></SelectTrigger>
                      <SelectContent>{subjectData?.items.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Duration (min)</Label>
                    <Input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1 glass-input" />
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Start Time</Label>
                    <Input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 glass-input" />
                  </div>
                  <div>
                    <Label>End Time</Label>
                    <Input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 glass-input" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Questions ({questions.length})</Label>
                    <Button onClick={addQuestion} variant="outline" size="sm"><Plus className="h-3.5 w-3.5 mr-1" /> Add Question</Button>
                  </div>
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
                    {questions.length === 0 && <p className="text-xs text-muted-foreground py-3 text-center">No questions added yet.</p>}
                    {questions.map((q, qi) => (
                      <div key={qi} className="glass-soft rounded-xl p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-mono">Q{qi + 1}</span>
                          <Select value={q.type} onValueChange={(v) => setQuestions(qs => qs.map((x, i) => i === qi ? { ...x, type: v } : x))}>
                            <SelectTrigger className="h-7 text-xs glass-input w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="mcq">Multiple Choice</SelectItem>
                              <SelectItem value="truefalse">True / False</SelectItem>
                              <SelectItem value="multiselect">Multi-select</SelectItem>
                              <SelectItem value="short">Short Answer</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input type="number" value={q.marks} onChange={(e) => setQuestions(qs => qs.map((x, i) => i === qi ? { ...x, marks: Number(e.target.value) } : x))} className="h-7 w-16 glass-input text-xs" />
                          <button onClick={() => setQuestions(qs => qs.filter((_, i) => i !== qi))} className="ml-auto p-1 text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                        <Input value={q.text} onChange={(e) => setQuestions(qs => qs.map((x, i) => i === qi ? { ...x, text: e.target.value } : x))} placeholder="Question text…" className="glass-input text-sm" />
                        {q.type !== "short" && (
                          <div className="mt-2 space-y-1.5">
                            {(q.type === "truefalse" ? [{ text: "True" }, { text: "False" }] : q.options).map((o, oi) => (
                              <div key={oi} className="flex items-center gap-2">
                                <button
                                  onClick={() => setQuestions(qs => qs.map((x, i) => i === qi ? { ...x, options: x.options.map((op, j) => j === oi ? { ...op, isCorrect: !op.isCorrect } : op) } : x))}
                                  className={`h-4 w-4 rounded ${o.isCorrect ? "bg-emerald-500" : "border-2 border-muted-foreground/40"}`}
                                />
                                <Input
                                  value={o.text}
                                  onChange={(e) => setQuestions(qs => qs.map((x, i) => i === qi ? { ...x, options: x.options.map((op, j) => j === oi ? { ...op, text: e.target.value } : op) } : x))}
                                  className="glass-input h-8 text-xs"
                                  placeholder={`Option ${oi + 1}`}
                                  disabled={q.type === "truefalse"}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button variant="outline" onClick={() => save(false)} disabled={saving}>Save Draft</Button>
                <Button onClick={() => save(true)} disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                  Publish
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      {loading ? <LoadingState label="Loading quizzes…" rows={4} /> :
       error ? <ErrorState message={error} onRetry={refetch} /> :
       !data || data.items.length === 0 ? (
        <GlassCard><EmptyState title="No quizzes yet" description="Create your first quiz to engage your students." action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> New Quiz</Button>} /></GlassCard>
       ) : (
        <div className="space-y-3">
          {data.items.map(q => (
            <GlassCard key={q.id}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{q.title}</h3>
                    <StatusBadge status={q.status} />
                  </div>
                  {q.description && <p className="text-xs text-muted-foreground mt-1">{q.description}</p>}
                  <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {q.duration} min</span>
                    <span>{q.questionCount} questions</span>
                    <span>{q.totalMarks} marks</span>
                    <span>Class {q.className ?? "—"}</span>
                    {q.subjectName && <span>{q.subjectName}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right mr-2">
                    <p className="text-lg font-bold">{q.attempts}</p>
                    <p className="text-[10px] text-muted-foreground">attempts</p>
                  </div>
                  {q.status === "draft" && (
                    <Button size="sm" onClick={() => publish(q.id)}><Send className="h-3.5 w-3.5 mr-1" /> Publish</Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => remove(q.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}

void BarChart3;
void Award;
