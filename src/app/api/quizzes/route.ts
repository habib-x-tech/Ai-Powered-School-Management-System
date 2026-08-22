import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit, pushNotification } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * GET /api/quizzes
 *   ?classId=...           → all quizzes for a class (teacher/admin)
 *   ?studentId=...         → quizzes visible to that student w/ attempt status
 *   ?teacherId=...         → quizzes authored by teacher
 *   ?id=...                → single quiz with questions + options
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const quizId = url.searchParams.get("id");

  if (quizId) {
    const quiz = await db.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: { orderBy: { order: "asc" }, include: { options: { orderBy: { order: "asc" } } } },
        class: true,
        teacher: { include: { profile: true } },
      },
    });
    if (!quiz) return Response.json({ error: "Not found" }, { status: 404 });

    // If student, mask correct answers
    if (user.role === "student") {
      const me = await db.student.findFirst({ where: { profileId: user.uid } });
      if (!me) return Response.json({ error: "Student profile missing" }, { status: 400 });
      // Verify visibility (class match)
      if (quiz.classId && quiz.classId !== me.classId) {
        return Response.json({ error: "Not available" }, { status: 403 });
      }
      const attempt = await db.quizAttempt.findUnique({
        where: { quizId_studentId: { quizId: quiz.id, studentId: me.id } },
        include: { answers: true },
      });
      const isSubmitted = !!attempt?.submittedAt;
      const maskCorrect = !isSubmitted;
      return Response.json({
        quiz: {
          id: quiz.id,
          title: quiz.title,
          description: quiz.description,
          duration: quiz.duration,
          startTime: quiz.startTime.toISOString(),
          endTime: quiz.endTime.toISOString(),
          totalMarks: quiz.totalMarks,
          negativeMark: quiz.negativeMark,
          shuffleQuestions: quiz.shuffleQuestions,
          showResult: quiz.showResult,
          status: quiz.status,
          className: quiz.class?.name ?? null,
          teacherName: quiz.teacher.profile.name,
        },
        questions: quiz.questions.map(q => ({
          id: q.id,
          type: q.type,
          text: q.text,
          marks: q.marks,
          difficulty: q.difficulty,
          order: q.order,
          explanation: maskCorrect ? null : q.explanation,
          options: q.options.map(o => ({
            id: o.id,
            text: o.text,
            order: o.order,
            ...(maskCorrect ? {} : { isCorrect: o.isCorrect }),
          })),
        })),
        attempt: attempt ? {
          id: attempt.id,
          startedAt: attempt.startedAt.toISOString(),
          submittedAt: attempt.submittedAt?.toISOString() ?? null,
          timeSpentSec: attempt.timeSpentSec,
          score: attempt.score,
          maxScore: attempt.maxScore,
          percentage: attempt.percentage,
          status: attempt.status,
          answers: attempt.answers.map(a => ({
            questionId: a.questionId,
            selectedOptions: a.selectedOptions ? JSON.parse(a.selectedOptions) : null,
            textAnswer: a.textAnswer,
            isCorrect: a.isCorrect,
            marksAwarded: a.marksAwarded,
          })),
        } : null,
      });
    }

    // Teacher / admin — full visibility
    return Response.json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        subjectId: quiz.subjectId,
        classId: quiz.classId,
        teacherId: quiz.teacherId,
        duration: quiz.duration,
        startTime: quiz.startTime.toISOString(),
        endTime: quiz.endTime.toISOString(),
        totalMarks: quiz.totalMarks,
        negativeMark: quiz.negativeMark,
        shuffleQuestions: quiz.shuffleQuestions,
        showResult: quiz.showResult,
        status: quiz.status,
        className: quiz.class?.name ?? null,
        teacherName: quiz.teacher.profile.name,
      },
      questions: quiz.questions.map(q => ({
        id: q.id,
        type: q.type,
        text: q.text,
        marks: q.marks,
        difficulty: q.difficulty,
        topic: q.topic,
        explanation: q.explanation,
        order: q.order,
        options: q.options.map(o => ({ id: o.id, text: o.text, isCorrect: o.isCorrect, order: o.order })),
      })),
    });
  }

  // ---- List quizzes ----
  const where: Record<string, unknown> = {};
  if (user.role === "student") {
    const me = await db.student.findFirst({ where: { profileId: user.uid } });
    if (!me) return Response.json({ items: [] });
    where.classId = me.classId;
    where.status = "published";
  } else if (user.role === "teacher") {
    const t = await db.teacher.findFirst({ where: { profileId: user.uid } });
    if (!t) return Response.json({ items: [] });
    where.teacherId = t.id;
  }

  const quizzes = await db.quiz.findMany({
    where,
    include: { class: true, subject: true, _count: { select: { questions: true, attempts: true } } },
    orderBy: { createdAt: "desc" },
  });

  // For students, attach attempt status
  let attemptMap = new Map<string, { status: string; score: number }>();
  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    const attempts = await db.quizAttempt.findMany({ where: { studentId: me.id } });
    attemptMap = new Map(attempts.map(a => [a.quizId, { status: a.status, score: a.percentage }]));
  }

  const items = quizzes.map(q => ({
    id: q.id,
    title: q.title,
    description: q.description,
    subjectName: q.subject?.name ?? null,
    className: q.class?.name ?? null,
    duration: q.duration,
    startTime: q.startTime.toISOString(),
    endTime: q.endTime.toISOString(),
    totalMarks: q.totalMarks,
    negativeMark: q.negativeMark,
    status: q.status,
    questionCount: q._count.questions,
    attempts: q._count.attempts,
    ...(user.role === "student" ? {
      attemptStatus: (attemptMap.get(q.id)?.status ?? "not-started") as "not-started" | "in-progress" | "submitted" | "auto-submitted",
      lastScore: attemptMap.get(q.id)?.score,
    } : {}),
  }));

  return Response.json({ items });
}

/**
 * POST /api/quizzes
 * Create a new quiz (teacher/admin) with questions & options
 * Body: { title, description?, subjectId?, classId, duration, startTime, endTime, totalMarks, negativeMark?, status, questions: [{ type, text, marks, difficulty?, explanation?, options: [{ text, isCorrect }] }] }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const teacher = user.role === "teacher"
      ? await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } })
      : await db.teacher.findFirst();
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });

    const body = await req.json();
    const { title, description, subjectId, classId, duration, startTime, endTime, totalMarks, negativeMark = 0, status = "draft", shuffleQuestions = false, showResult = true, questions = [] } = body;

    if (!title || !classId || !duration || !startTime || !endTime) {
      return Response.json({ error: "Missing required fields" }, { status: 400 });
    }

    const quiz = await db.quiz.create({
      data: {
        title,
        description,
        subjectId: subjectId ?? null,
        classId,
        teacherId: teacher.id,
        duration: Number(duration),
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        totalMarks: Number(totalMarks) || questions.reduce((s: number, q: { marks: number }) => s + q.marks, 0),
        negativeMark: Number(negativeMark),
        status,
        shuffleQuestions,
        showResult,
        questions: {
          create: questions.map((q: { type: string; text: string; marks: number; difficulty?: string; explanation?: string; options: { text: string; isCorrect: boolean }[] }, idx: number) => ({
            type: q.type,
            text: q.text,
            marks: Number(q.marks),
            difficulty: q.difficulty ?? "medium",
            explanation: q.explanation,
            order: idx,
            options: {
              create: q.options.map((o, oi) => ({ text: o.text, isCorrect: !!o.isCorrect, order: oi })),
            },
          })),
        },
      },
      include: { questions: { include: { options: true } } },
    });

    if (status === "published") {
      // Notify all students in class
      const students = await db.student.findMany({ where: { classId }, select: { profileId: true } });
      await Promise.all(students.map(s => pushNotification({
        userId: s.profileId,
        title: "New quiz available",
        message: `${quiz.title} — ${duration} min, due ${new Date(endTime).toLocaleDateString()}`,
        type: "quiz",
        link: "quizzes",
      })));
    }

    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "QUIZ_CREATED", entity: "quiz", entityId: quiz.id, metadata: { title, classId, status } });
    return Response.json({ ok: true, id: quiz.id });
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

/**
 * PATCH /api/quizzes  — update quiz or publish
 * DELETE /api/quizzes — delete
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const body = await req.json();
    const { id, action } = body;
    if (!id) return Response.json({ error: "id required" }, { status: 400 });

    if (action === "publish") {
      await db.quiz.update({ where: { id }, data: { status: "published" } });
      const quiz = await db.quiz.findUniqueOrThrow({ where: { id }, select: { classId: true, title: true, duration: true, endTime: true } });
      const students = await db.student.findMany({ where: { classId: quiz.classId as string }, select: { profileId: true } });
      await Promise.all(students.map(s => pushNotification({
        userId: s.profileId,
        title: "New quiz available",
        message: `${quiz.title} — ${quiz.duration} min, due ${new Date(quiz.endTime).toLocaleDateString()}`,
        type: "quiz",
        link: "quizzes",
      })));
      await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "QUIZ_PUBLISHED", entity: "quiz", entityId: id });
      return Response.json({ ok: true });
    }
    if (action === "archive") {
      await db.quiz.update({ where: { id }, data: { status: "archived" } });
      return Response.json({ ok: true });
    }
    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) return Response.json({ error: "id required" }, { status: 400 });
    await db.quiz.delete({ where: { id } });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "QUIZ_DELETED", entity: "quiz", entityId: id });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
