"use client";
import { useEffect, useState } from "react";
import { useApi, apiPost } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle, ErrorState } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Clock, ChevronLeft, ChevronRight, CheckCircle2, AlertTriangle, Loader2, Trophy, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

interface QuizListItem {
  id: string; title: string; description: string | null; subjectName: string | null;
  className: string | null; duration: number; startTime: string; endTime: string;
  totalMarks: number; negativeMark: number; status: string; questionCount: number;
  attemptStatus: "not-started" | "in-progress" | "submitted" | "auto-submitted"; lastScore?: number;
}

interface QuizDetail {
  quiz: {
    id: string; title: string; description: string | null; duration: number;
    startTime: string; endTime: string; totalMarks: number; negativeMark: number;
    shuffleQuestions: boolean; showResult: boolean; status: string; className: string | null; teacherName: string;
  };
  questions: {
    id: string; type: "mcq" | "truefalse" | "multiselect" | "short";
    text: string; marks: number; difficulty: string; order: number; explanation: string | null;
    options: { id: string; text: string; order: number; isCorrect?: boolean }[];
  }[];
  attempt: {
    id: string; startedAt: string; submittedAt: string | null; timeSpentSec: number | null;
    score: number; maxScore: number; percentage: number; status: string;
    answers: { questionId: string; selectedOptions: string[] | null; textAnswer: string | null; isCorrect: boolean | null; marksAwarded: number | null }[];
  } | null;
}

export function StudentQuizzes() {
  const { data, loading, error, refetch } = useApi<{ items: QuizListItem[] }>("/api/quizzes");
  const [activeQuiz, setActiveQuiz] = useState<string | null>(null);

  if (activeQuiz) {
    return <QuizRunner quizId={activeQuiz} onExit={() => { setActiveQuiz(null); refetch(); }} />;
  }

  if (loading) return <LoadingState label="Loading quizzes…" />;
  if (error || !data) return <ErrorState message={error || "Failed to load quizzes"} onRetry={refetch} />;

  const now = Date.now();
  const available = data.items.filter(q => new Date(q.startTime).getTime() <= now && new Date(q.endTime).getTime() >= now && q.attemptStatus !== "submitted" && q.attemptStatus !== "auto-submitted");
  const upcoming = data.items.filter(q => new Date(q.startTime).getTime() > now);
  const completed = data.items.filter(q => q.attemptStatus === "submitted" || q.attemptStatus === "auto-submitted");

  return (
    <div className="space-y-6">
      <PageHeader title="Quizzes" subtitle="Take available quizzes and review your past performance." />

      <GlassCard>
        <SectionTitle title="Available Now" />
        {available.length === 0 ? (
          <EmptyState title="No quizzes available" description="Check back later for new quizzes." icon={<Clock className="h-5 w-5" />} />
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {available.map(q => (
              <div key={q.id} className="glass-soft rounded-xl p-4 hover-lift">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{q.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{q.subjectName ?? "General"} • {q.className ?? ""}</p>
                  </div>
                  <StatusBadge status={q.attemptStatus === "not-started" ? "pending" : "in-review"} />
                </div>
                <div className="flex flex-wrap gap-3 mt-3 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {q.duration} min</span>
                  <span>{q.questionCount} Q</span>
                  <span>{q.totalMarks} marks</span>
                  {q.negativeMark > 0 && <span className="text-rose-500">−{q.negativeMark} wrong</span>}
                </div>
                <Button onClick={() => setActiveQuiz(q.id)} className="w-full mt-3" size="sm">
                  {q.attemptStatus === "in-progress" ? "Resume" : "Start Quiz"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <SectionTitle title="Upcoming" />
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming quizzes" />
        ) : (
          <div className="space-y-2">
            {upcoming.map(q => (
              <div key={q.id} className="flex items-center justify-between glass-soft rounded-xl p-3">
                <div>
                  <p className="text-sm font-medium">{q.title}</p>
                  <p className="text-[11px] text-muted-foreground">Starts {new Date(q.startTime).toLocaleString()}</p>
                </div>
                <StatusBadge status="pending" />
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <GlassCard>
        <SectionTitle title="Completed" />
        {completed.length === 0 ? (
          <EmptyState title="No completed quizzes yet" />
        ) : (
          <div className="space-y-2">
            {completed.map(q => (
              <div key={q.id} className="flex items-center justify-between glass-soft rounded-xl p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{q.title}</p>
                  <p className="text-[11px] text-muted-foreground">{q.subjectName ?? "General"} • Submitted</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold">{q.lastScore ?? 0}%</p>
                    <p className="text-[10px] text-muted-foreground">Score</p>
                  </div>
                  <Trophy className={`h-4 w-4 ${(q.lastScore ?? 0) >= 80 ? "text-amber-500" : "text-muted-foreground"}`} />
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}

function QuizRunner({ quizId, onExit }: { quizId: string; onExit: () => void }) {
  const { data, loading, error } = useApi<{ quiz: QuizDetail["quiz"]; questions: QuizDetail["questions"]; attempt: QuizDetail["attempt"] }>(`/api/quizzes?id=${quizId}`);
  const [answers, setAnswers] = useState<Record<string, { selected: string[]; text: string }>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; maxScore: number; percentage: number; showResult: boolean } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!data) return;
    const durationSec = data.quiz.duration * 60;
    const endTime = new Date(data.quiz.endTime).getTime();
    const startMs = data.attempt ? new Date(data.attempt.startedAt).getTime() : Date.now();
    const elapsed = Math.floor((Date.now() - startMs) / 1000);
    const left = Math.max(0, Math.min(durationSec - elapsed, Math.floor((endTime - Date.now()) / 1000)));
    setSecondsLeft(left);
  }, [data]);

  useEffect(() => {
    if (!data || secondsLeft <= 0 || result) return;
    const t = setInterval(() => setSecondsLeft(s => {
      if (s <= 1) {
        clearInterval(t);
        void handleSubmit("auto-submit");
        return 0;
      }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [secondsLeft, data, result]);

  if (loading) return <LoadingState label="Loading quiz…" />;
  if (error || !data) return <ErrorState message={error || "Failed to load quiz"} onRetry={onExit} />;

  // If already submitted, show result summary
  if (data.attempt?.submittedAt && !result) {
    return (
      <GlassCard>
        <div className="text-center py-6">
          <Trophy className="h-12 w-12 text-amber-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold">Already Submitted</h2>
          <p className="text-sm text-muted-foreground mt-1">Your score for this quiz</p>
          <p className="text-3xl font-bold mt-3">{data.attempt.percentage}%</p>
          <p className="text-sm text-muted-foreground">{data.attempt.score} / {data.attempt.maxScore} marks</p>
          <Button onClick={onExit} className="mt-6" variant="outline">Back to quizzes</Button>
        </div>
      </GlassCard>
    );
  }

  const questions = data.questions;
  const q = questions[currentIdx];

  const handleSubmit = async (action: "submit" | "auto-submit") => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([qid, a]) => ({
        questionId: qid,
        selectedOptions: a.selected,
        textAnswer: a.text,
      }));
      const res = await apiPost("/api/quizzes/attempt", {
        quizId, action, answers: formattedAnswers,
        timeSpentSec: data.quiz.duration * 60 - secondsLeft,
      });
      setResult({ score: res.score as number, maxScore: res.maxScore as number, percentage: res.percentage as number, showResult: res.showResult as boolean });
      if (action === "auto-submit") toast.info("Time's up — your quiz was auto-submitted.");
      else toast.success("Quiz submitted!");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <GlassCard>
        <div className="text-center py-8">
          <Trophy className="h-16 w-16 text-amber-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold">Quiz Submitted!</h2>
          {result.showResult ? (
            <>
              <p className="text-sm text-muted-foreground mt-2">Your score</p>
              <p className="text-5xl font-bold mt-3 gradient-text">{result.percentage}%</p>
              <p className="text-sm text-muted-foreground mt-2">{result.score} / {result.maxScore} marks</p>
              <div className="mt-6 max-w-md mx-auto space-y-2 text-left">
                {questions.map((qu, i) => {
                  const ans = answers[qu.id];
                  const userAnswer = ans?.selected?.length ? ans.selected.map(sid => qu.options.find(o => o.id === sid)?.text).join(", ") : ans?.text || "—";
                  const correct = qu.options.filter(o => o.isCorrect).map(o => o.text).join(", ");
                  const isCorrect = qu.type === "short" ? (userAnswer?.toLowerCase().trim() === correct.toLowerCase().trim()) : (userAnswer === correct);
                  return (
                    <div key={qu.id} className={`glass-soft rounded-xl p-3 ${isCorrect ? "border-emerald-500/30" : "border-rose-500/30"}`}>
                      <div className="flex items-start gap-2">
                        {isCorrect ? <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5" /> : <AlertTriangle className="h-4 w-4 text-rose-500 mt-0.5" />}
                        <div className="flex-1">
                          <p className="text-xs font-medium">Q{i + 1}. {qu.text}</p>
                          <p className="text-[11px] text-muted-foreground mt-1">Your answer: <span className={isCorrect ? "text-emerald-500" : "text-rose-500"}>{userAnswer}</span></p>
                          {!isCorrect && <p className="text-[11px] text-emerald-500 mt-0.5">Correct: {correct}</p>}
                          {qu.explanation && <p className="text-[11px] text-muted-foreground italic mt-1">{qu.explanation}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground mt-2">Your submission has been recorded. Results will be announced later.</p>
          )}
          <Button onClick={onExit} className="mt-6">Back to quizzes</Button>
        </div>
      </GlassCard>
    );
  }

  const toggleOption = (qid: string, optId: string, multi: boolean) => {
    setAnswers(prev => {
      const cur = prev[qid] ?? { selected: [], text: "" };
      let selected = cur.selected;
      if (multi) {
        selected = selected.includes(optId) ? selected.filter(x => x !== optId) : [...selected, optId];
      } else {
        selected = [optId];
      }
      return { ...prev, [qid]: { ...cur, selected } };
    });
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const answeredCount = Object.values(answers).filter(a => a.selected.length > 0 || a.text.trim().length > 0).length;
  const isLast = currentIdx === questions.length - 1;
  const isMulti = q?.type === "multiselect";

  return (
    <div className="space-y-4">
      <GlassCard>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold truncate">{data.quiz.title}</h2>
            <p className="text-xs text-muted-foreground">{data.quiz.teacherName} • {questions.length} questions • {data.quiz.totalMarks} marks</p>
          </div>
          <div className="flex items-center gap-2">
            <div className={`rounded-xl px-3 py-2 font-mono text-sm font-bold ${secondsLeft < 60 ? "bg-rose-500/15 text-rose-500" : "glass-soft"}`}>
              <Clock className="h-3.5 w-3.5 inline mr-1" /> {mm}:{ss}
            </div>
            <Button onClick={onExit} variant="ghost" size="sm">Exit</Button>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>Progress</span>
            <span>{answeredCount} / {questions.length} answered</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
          </div>
        </div>
      </GlassCard>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIdx}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.18 }}
        >
          <GlassCard>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-muted-foreground">Question {currentIdx + 1} of {questions.length}</span>
              <span className="text-[10px] rounded-full bg-primary/10 text-primary px-2 py-0.5 capitalize">{q.type.replace("-", " ")} • {q.marks} marks • {q.difficulty}</span>
            </div>
            <p className="text-base font-medium mb-4">{q.text}</p>

            {isMulti && <p className="text-[11px] text-muted-foreground mb-2">Select all that apply.</p>}

            <div className="space-y-2">
              {q.options.map(o => {
                const checked = answers[q.id]?.selected.includes(o.id);
                return (
                  <button
                    key={o.id}
                    onClick={() => toggleOption(q.id, o.id, isMulti)}
                    className={`w-full text-left rounded-xl p-3 border transition-all flex items-center gap-3 ${
                      checked
                        ? "bg-primary/15 border-primary text-foreground"
                        : "glass-soft border-border/40 hover:bg-card/80"
                    }`}
                  >
                    <div className={`h-4 w-4 rounded-${isMulti ? "md" : "full"} border-2 ${checked ? "bg-primary border-primary" : "border-muted-foreground/40"} flex items-center justify-center`}>
                      {checked && <CheckCircle2 className="h-3 w-3 text-primary-foreground" />}
                    </div>
                    <span className="text-sm">{o.text}</span>
                  </button>
                );
              })}
              {q.type === "short" && (
                <textarea
                  value={answers[q.id]?.text ?? ""}
                  onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: { selected: [], text: e.target.value } }))}
                  placeholder="Type your answer…"
                  className="w-full glass-input rounded-xl p-3 text-sm min-h-24 outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}
            </div>

            <div className="flex items-center justify-between mt-5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentIdx(i => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              {isLast ? (
                <Button
                  onClick={() => handleSubmit("submit")}
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                  Submit Quiz
                </Button>
              ) : (
                <Button size="sm" onClick={() => setCurrentIdx(i => Math.min(questions.length - 1, i + 1))}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </GlassCard>
        </motion.div>
      </AnimatePresence>

      <GlassCard>
        <SectionTitle title="Question Map" />
        <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
          {questions.map((qu, i) => {
            const ans = answers[qu.id];
            const answered = (ans?.selected?.length ?? 0) > 0 || (ans?.text?.trim().length ?? 0) > 0;
            return (
              <button
                key={qu.id}
                onClick={() => setCurrentIdx(i)}
                className={`aspect-square rounded-lg text-xs font-medium border transition-all ${
                  i === currentIdx ? "bg-primary text-primary-foreground border-primary ring-2 ring-primary/30" :
                  answered ? "bg-emerald-500/15 text-emerald-600 border-emerald-500/30" :
                  "glass-soft border-border/40 text-muted-foreground"
                }`}
              >{i + 1}</button>
            );
          })}
        </div>
        <Button
          onClick={() => { if (confirm("Submit quiz now? This cannot be undone.")) handleSubmit("submit"); }}
          variant="outline"
          size="sm"
          className="w-full mt-4"
          disabled={submitting}
        >
          <RotateCcw className="h-3.5 w-3.5 mr-2" /> Submit Early
        </Button>
      </GlassCard>
    </div>
  );
}
