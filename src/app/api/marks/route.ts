import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * GET /api/marks
 *   ?examId=...              → all marks for the exam (teacher/admin)
 *   ?examId=...&studentId=...→ single student's marks for exam
 *   ?studentId=...           → all marks for the student (any role)
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const examId = url.searchParams.get("examId");
  const studentId = url.searchParams.get("studentId");

  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    const where = { studentId: me.id, ...(examId ? { examId } : {}) };
    const marks = await db.mark.findMany({
      where,
      include: { subject: true, exam: true },
      orderBy: { exam: { createdAt: "desc" } },
    });
    return Response.json({ items: marks.map(m => ({
      id: m.id,
      examId: m.examId,
      examName: m.exam.name,
      examType: m.exam.type,
      subjectName: m.subject.name,
      marks: m.marks,
      maxMarks: m.maxMarks,
      grade: m.grade,
      remarks: m.remarks,
    })) });
  }

  const where: Record<string, unknown> = {};
  if (examId) where.examId = examId;
  if (studentId) where.studentId = studentId;

  const marks = await db.mark.findMany({
    where,
    include: { student: { include: { profile: true } }, subject: true, exam: true, teacher: { include: { profile: true } } },
    orderBy: [{ student: { rollNumber: "asc" } }, { subject: { name: "asc" } }],
  });
  return Response.json({ items: marks.map(m => ({
    id: m.id,
    examId: m.examId,
    examName: m.exam.name,
    studentId: m.studentId,
    studentName: m.student.profile.name,
    rollNumber: m.student.rollNumber,
    subjectId: m.subjectId,
    subjectName: m.subject.name,
    marks: m.marks,
    maxMarks: m.maxMarks,
    grade: m.grade,
    remarks: m.remarks,
    teacherName: m.teacher.profile.name,
    updatedAt: m.updatedAt.toISOString(),
  })) });
}

/** POST single mark entry */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const teacher = user.role === "teacher"
      ? await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } })
      : await db.teacher.findFirst();
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });
    const body = await req.json();
    const { examId, studentId, subjectId, marks, maxMarks, remarks } = body;
    if (!examId || !studentId || !subjectId || marks === undefined) {
      return Response.json({ error: "Missing fields" }, { status: 400 });
    }
    const pct = (Number(marks) / Number(maxMarks || 100)) * 100;
    const grade = gradeFor(pct);
    const mark = await db.mark.upsert({
      where: { examId_studentId_subjectId: { examId, studentId, subjectId } },
      update: { marks: Number(marks), maxMarks: Number(maxMarks), grade, remarks, teacherId: teacher.id },
      create: { examId, studentId, subjectId, teacherId: teacher.id, marks: Number(marks), maxMarks: Number(maxMarks), grade, remarks },
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "MARKS_UPDATED", entity: "mark", entityId: mark.id, metadata: { examId, studentId, subjectId, marks } });
    return Response.json({ ok: true, id: mark.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

function gradeFor(pct: number): string {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}
