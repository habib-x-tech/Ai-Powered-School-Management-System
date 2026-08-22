import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * POST /api/quizzes/attempt
 * { quizId, action: "start" | "submit" | "auto-submit", answers?: [{ questionId, selectedOptions?, textAnswer? }], timeSpentSec? }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("student");
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    const body = await req.json();
    const { quizId, action, answers, timeSpentSec } = body;
    if (!quizId || !action) return Response.json({ error: "Missing fields" }, { status: 400 });

    const quiz = await db.quiz.findUnique({
      where: { id: quizId },
      include: { questions: { include: { options: true } } },
    });
    if (!quiz) return Response.json({ error: "Quiz not found" }, { status: 404 });
    if (quiz.status !== "published") return Response.json({ error: "Quiz not available" }, { status: 400 });
    if (quiz.classId && quiz.classId !== me.classId) return Response.json({ error: "Not available for your class" }, { status: 403 });
    const now = new Date();
    if (now < quiz.startTime) return Response.json({ error: "Quiz not started yet" }, { status: 400 });
    if (now > quiz.endTime) return Response.json({ error: "Quiz ended" }, { status: 400 });

    if (action === "start") {
      const existing = await db.quizAttempt.findUnique({
        where: { quizId_studentId: { quizId, studentId: me.id } },
      });
      if (existing && existing.submittedAt) {
        return Response.json({ error: "Already submitted", attemptId: existing.id });
      }
      if (existing) return Response.json({ attemptId: existing.id });
      const attempt = await db.quizAttempt.create({
        data: { quizId, studentId: me.id, maxScore: quiz.totalMarks, status: "in-progress" },
      });
      return Response.json({ attemptId: attempt.id });
    }

    if (action === "submit" || action === "auto-submit") {
      const attempt = await db.quizAttempt.findUnique({
        where: { quizId_studentId: { quizId, studentId: me.id } },
      });
      if (!attempt) return Response.json({ error: "No active attempt" }, { status: 404 });
      if (attempt.submittedAt) return Response.json({ error: "Already submitted" }, { status: 400 });

      // Replace prior answers
      await db.quizAnswer.deleteMany({ where: { attemptId: attempt.id } });

      let score = 0;
      const gradedAnswers: Array<{
        attemptId: string;
        questionId: string;
        selectedOptions: string | null;
        textAnswer: string | null;
        isCorrect: boolean;
        marksAwarded: number;
      }> = [];
      for (const ans of (answers ?? [])) {
        const q = quiz.questions.find(qq => qq.id === ans.questionId);
        if (!q) continue;
        let isCorrect = false;
        let marksAwarded = 0;
        if (q.type === "mcq" || q.type === "truefalse") {
          const correctIds = q.options.filter(o => o.isCorrect).map(o => o.id).sort();
          const selectedIds = (ans.selectedOptions ?? []).sort() as string[];
          isCorrect = correctIds.length > 0 && correctIds.every(id => selectedIds.includes(id)) && selectedIds.length === correctIds.length;
        } else if (q.type === "multiselect") {
          const correctIds = q.options.filter(o => o.isCorrect).map(o => o.id).sort();
          const selectedIds = (ans.selectedOptions ?? []).sort() as string[];
          isCorrect = correctIds.length > 0 && correctIds.every(id => selectedIds.includes(id)) && selectedIds.every(id => correctIds.includes(id));
        } else if (q.type === "short") {
          // short answer: auto-match against first correct option text (case-insensitive)
          const correctText = q.options.find(o => o.isCorrect)?.text?.toLowerCase().trim();
          isCorrect = !!correctText && ans.textAnswer?.toLowerCase().trim() === correctText;
        }
        if (isCorrect) {
          marksAwarded = q.marks;
          score += q.marks;
        } else if (ans.selectedOptions?.length || ans.textAnswer) {
          marksAwarded = -quiz.negativeMark;
          score -= quiz.negativeMark;
        }
        gradedAnswers.push({
          attemptId: attempt.id,
          questionId: q.id,
          selectedOptions: ans.selectedOptions ? JSON.stringify(ans.selectedOptions) : null,
          textAnswer: ans.textAnswer ?? null,
          isCorrect,
          marksAwarded,
        });
      }
      await db.quizAnswer.createMany({ data: gradedAnswers });

      const maxScore = quiz.totalMarks;
      const percentage = maxScore > 0 ? Math.max(0, Math.round((score / maxScore) * 1000) / 10) : 0;
      await db.quizAttempt.update({
        where: { id: attempt.id },
        data: {
          submittedAt: new Date(),
          timeSpentSec: timeSpentSec ?? null,
          score,
          maxScore,
          percentage,
          status: action === "auto-submit" ? "auto-submitted" : "submitted",
        },
      });

      return Response.json({
        ok: true,
        attemptId: attempt.id,
        score,
        maxScore,
        percentage,
        showResult: quiz.showResult,
      });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
