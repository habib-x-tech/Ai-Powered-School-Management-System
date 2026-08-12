import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET /api/reports?type=attendance|performance|syllabus|ranking&classId=&from=&to= */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const type = url.searchParams.get("type") || "attendance";
  const classId = url.searchParams.get("classId");
  const fromStr = url.searchParams.get("from");
  const toStr = url.searchParams.get("to");

  const from = fromStr ? new Date(fromStr) : new Date(Date.now() - 30 * 86400000);
  const to = toStr ? new Date(toStr) : new Date();

  if (type === "attendance") {
    if (!classId) return Response.json({ error: "classId required" }, { status: 400 });
    const students = await db.student.findMany({
      where: { classId },
      include: { profile: true, section: true },
      orderBy: { rollNumber: "asc" },
    });
    const rows = await Promise.all(students.map(async s => {
      const records = await db.attendance.findMany({ where: { studentId: s.id, date: { gte: from, lte: to } } });
      const total = records.length;
      const present = records.filter(r => r.status === "present").length;
      return {
        id: s.id, rollNumber: s.rollNumber, name: s.profile.name, section: s.section?.name ?? null,
        total, present, absent: total - present,
        percentage: total ? Math.round((present / total) * 100) : 0,
      };
    }));
    return Response.json({ type: "attendance", from: from.toISOString(), to: to.toISOString(), classId, items: rows });
  }

  if (type === "performance") {
    const where: Record<string, unknown> = { published: true };
    if (classId) where.exam = { classId };
    const results = await db.result.findMany({
      where,
      include: { exam: { include: { class: true } }, student: { include: { profile: true, section: true } } },
      orderBy: { percentage: "desc" },
    });
    const items = results.map(r => ({
      id: r.id, studentName: r.student.profile.name, rollNumber: r.student.rollNumber,
      className: r.exam.class.name, section: r.student.section?.name ?? null,
      examName: r.exam.name, totalMarks: r.totalMarks, maxMarks: r.maxMarks,
      percentage: r.percentage, grade: r.grade, rank: r.rank, status: r.status,
    }));
    return Response.json({ type: "performance", items });
  }

  if (type === "syllabus") {
    const syllabi = await db.syllabus.findMany({
      where: classId ? { classId } : undefined,
      include: { subject: true, class: true, teacher: { include: { profile: true } }, chapters: true },
    });
    const items = syllabi.map(s => {
      const total = s.chapters.length;
      const done = s.chapters.filter(c => c.status === "completed").length;
      return {
        id: s.id, subjectName: s.subject.name, className: s.class.name,
        teacherName: s.teacher?.profile.name ?? null,
        totalChapters: total, completedChapters: done,
        progress: total ? Math.round((done / total) * 100) : 0,
      };
    });
    return Response.json({ type: "syllabus", items });
  }

  if (type === "ranking") {
    if (!classId) return Response.json({ error: "classId required" }, { status: 400 });
    const results = await db.result.findMany({
      where: { exam: { classId }, published: true },
      include: { exam: true, student: { include: { profile: true, section: true } } },
      orderBy: { totalMarks: "desc" },
    });
    // Group by exam, then rank
    const byExam = new Map<string, typeof results>();
    for (const r of results) {
      const arr = byExam.get(r.examId) ?? [];
      arr.push(r);
      byExam.set(r.examId, arr);
    }
    const items = Array.from(byExam.entries()).flatMap(([examId, rs]) =>
      rs.map((r, i) => ({
        examId, examName: r.exam.name,
        rank: i + 1, studentName: r.student.profile.name,
        rollNumber: r.student.rollNumber, section: r.student.section?.name ?? null,
        totalMarks: r.totalMarks, maxMarks: r.maxMarks, percentage: r.percentage, grade: r.grade,
      }))
    );
    return Response.json({ type: "ranking", items });
  }

  if (type === "quiz-analytics") {
    let quizzes;
    if (user.role === "teacher") {
      const t = await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } });
      quizzes = await db.quiz.findMany({
        where: { teacherId: t.id },
        include: {
          subject: true,
          class: true,
          attempts: true,
          questions: { include: { options: true, answers: true } },
        },
      });
    } else {
      quizzes = await db.quiz.findMany({
        include: {
          subject: true,
          class: true,
          attempts: true,
          questions: { include: { options: true, answers: true } },
        },
      });
    }
    const items = quizzes.map(q => {
      const scores = q.attempts.map(a => a.percentage);
      const avg = scores.length ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length) : 0;
      const highest = scores.length ? Math.max(...scores) : 0;
      const lowest = scores.length ? Math.min(...scores) : 0;
      const questionPerf = q.questions.map(qu => {
        const correctCount = qu.answers.filter(a => a.isCorrect).length;
        const totalAnswers = qu.answers.length;
        return {
          questionText: qu.text.slice(0, 80),
          correctCount, totalAnswers,
          accuracy: totalAnswers ? Math.round((correctCount / totalAnswers) * 100) : 0,
        };
      });
      return {
        id: q.id, title: q.title, subjectName: q.subject?.name ?? null, className: q.class?.name ?? null,
        attempts: q.attempts.length, avg, highest, lowest,
        questionPerformance: questionPerf,
      };
    });
    return Response.json({ type: "quiz-analytics", items });
  }

  return Response.json({ error: "Unknown report type" }, { status: 400 });
}

void requireRole;
