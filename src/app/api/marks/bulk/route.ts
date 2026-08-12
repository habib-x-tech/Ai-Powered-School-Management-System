import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getGradeRules } from "@/lib/settings";
import { gradeForPercentage } from "@/types";
import { logAudit, pushNotification } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * POST /api/marks/bulk
 * { examId, entries: [{ studentId, subjectId, marks, maxMarks, remarks? }] }
 * Computes results automatically if ?compute=true
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const teacher = user.role === "teacher"
      ? await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } })
      : await db.teacher.findFirst();
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });
    const body = await req.json();
    const { examId, entries } = body;
    if (!examId || !Array.isArray(entries)) return Response.json({ error: "Missing fields" }, { status: 400 });

    const exam = await db.exam.findUniqueOrThrow({ where: { id: examId }, include: { class: true } });
    const rules = await getGradeRules();

    const results: { id: string }[] = [];
    for (const e of entries) {
      const pct = (Number(e.marks) / Number(e.maxMarks || 100)) * 100;
      const grade = gradeForPercentage(pct, rules).grade;
      const mark = await db.mark.upsert({
        where: { examId_studentId_subjectId: { examId, studentId: e.studentId, subjectId: e.subjectId } },
        update: { marks: Number(e.marks), maxMarks: Number(e.maxMarks), grade, remarks: e.remarks ?? null, teacherId: teacher.id },
        create: { examId, studentId: e.studentId, subjectId: e.subjectId, teacherId: teacher.id, marks: Number(e.marks), maxMarks: Number(e.maxMarks), grade, remarks: e.remarks ?? null },
      });
      results.push(mark);
    }

    // Optionally compute results for each student in this exam
    const studentIds = Array.from(new Set(entries.map((e: { studentId: string }) => e.studentId)));
    for (const studentId of studentIds) {
      const allMarks = await db.mark.findMany({ where: { examId, studentId } });
      if (allMarks.length === 0) continue;
      const total = allMarks.reduce((s, m) => s + m.marks, 0);
      const max = allMarks.reduce((s, m) => s + m.maxMarks, 0);
      const percentage = max > 0 ? (total / max) * 100 : 0;
      const grade = gradeForPercentage(percentage, rules).grade;
      const status = percentage >= exam.passingMarks / exam.maxMarks * 100 ? "pass" : "fail";
      await db.result.upsert({
        where: { examId_studentId: { examId, studentId } },
        update: { totalMarks: total, maxMarks: max, percentage, grade, status },
        create: { examId, studentId, totalMarks: total, maxMarks: max, percentage, grade, status, published: false },
      });
    }

    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "MARKS_BULK_UPDATED", entity: "exam", entityId: examId, metadata: { count: entries.length } });
    return Response.json({ ok: true, count: results.length });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

/**
 * POST /api/marks/bulk?compute=true
 * { examId } — recompute results for all students with marks in this exam
 */
export async function PUT(req: NextRequest) {
  try {
    await requireRole("teacher", "admin");
    const body = await req.json();
    const { examId } = body;
    if (!examId) return Response.json({ error: "examId required" }, { status: 400 });
    const exam = await db.exam.findUniqueOrThrow({ where: { id: examId } });
    const rules = await getGradeRules();

    const marks = await db.mark.findMany({ where: { examId } });
    const byStudent = new Map<string, typeof marks>();
    for (const m of marks) {
      const arr = byStudent.get(m.studentId) ?? [];
      arr.push(m);
      byStudent.set(m.studentId, arr);
    }

    for (const [studentId, ms] of byStudent.entries()) {
      const total = ms.reduce((s, m) => s + m.marks, 0);
      const max = ms.reduce((s, m) => s + m.maxMarks, 0);
      const percentage = max > 0 ? (total / max) * 100 : 0;
      const grade = gradeForPercentage(percentage, rules).grade;
      const status = percentage >= exam.passingMarks / exam.maxMarks * 100 ? "pass" : "fail";
      await db.result.upsert({
        where: { examId_studentId: { examId, studentId } },
        update: { totalMarks: total, maxMarks: max, percentage, grade, status },
        create: { examId, studentId, totalMarks: total, maxMarks: max, percentage, grade, status, published: false },
      });
    }

    // Compute ranks
    const results = await db.result.findMany({ where: { examId }, orderBy: { totalMarks: "desc" } });
    for (let i = 0; i < results.length; i++) {
      await db.result.update({ where: { id: results[i].id }, data: { rank: i + 1 } });
    }

    return Response.json({ ok: true, count: results.length });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
