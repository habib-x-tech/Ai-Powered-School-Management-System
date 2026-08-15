"use client";
import { useApi, apiPost, apiDelete } from "@/hooks/use-api";
import { GlassCard, PageHeader, EmptyState, LoadingState, StatusBadge, SectionTitle } from "@/components/kam/primitives";
import { Button } from "@/components/ui/button";
import { Send, Trash2, BookOpen, Bell } from "lucide-react";
import { toast } from "sonner";

interface QuizItem { id: string; title: string; subjectName: string | null; className: string | null; duration: number; totalMarks: number; status: string; questionCount: number; attempts: number }

export function AdminQuizzes() {
  const { data, loading, error, refetch } = useApi<{ items: QuizItem[] }>("/api/quizzes");

  const publish = async (id: string) => {
    try { await apiPost("/api/quizzes", { id, action: "publish" }); toast.success("Quiz published."); refetch(); }
    catch (e) { toast.error((e as Error).message); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this quiz?")) return;
    try { await apiDelete(`/api/quizzes?id=${id}`); toast.success("Quiz deleted."); refetch(); }
    catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="All Quizzes" subtitle="School-wide quiz management." />
      {loading ? <LoadingState label="Loading…" rows={4} /> :
       error ? <EmptyState title="Failed to load" description={error} /> :
       !data || data.items.length === 0 ? <GlassCard className="bg-violet-50/20 dark:bg-violet-500/3"><EmptyState icon={<BookOpen className="h-6 w-6" />} title="No quizzes yet" description="Published quizzes will appear here." /></GlassCard> : (
        <GlassCard>
          <SectionTitle title={`${data.items.length} Quizzes`} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground border-b border-border/40">
                <th className="py-2">Title</th><th>Class</th><th>Subject</th><th className="text-center">Questions</th><th className="text-center">Attempts</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {data.items.map(q => (
                  <tr key={q.id} className="border-b border-border/20">
                    <td className="py-2 font-medium"><div className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-muted-foreground" /> {q.title}</div></td>
                    <td className="text-xs">{q.className ?? "—"}</td>
                    <td className="text-xs">{q.subjectName ?? "—"}</td>
                    <td className="text-center text-xs">{q.questionCount}</td>
                    <td className="text-center text-xs">{q.attempts}</td>
                    <td><StatusBadge status={q.status} /></td>
                    <td>
                      <div className="flex gap-1">
                        {q.status !== "published" && (
                          <Button size="sm" variant="ghost" onClick={() => publish(q.id)}><Send className="h-3.5 w-3.5" /></Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => remove(q.id)} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
