import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getGradeRules } from "@/lib/settings";
import { gradeForPercentage, type ResultView } from "@/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/results
 *   ?studentId=...   → all results for that student
 *   ?examId=...      → all results for that exam (admin/teacher)
 *   ?id=...          → single result
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const studentId = url.searchParams.get("studentId");
  const examId = url.searchParams.get("examId");
  const id = url.searchParams.get("id");

  // Students can only fetch their own
  let effectiveStudentId = studentId;
  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    effectiveStudentId = me.id;
  }

  if (id) {
    const r = await db.result.findUnique({
      where: { id },
      include: { exam: { include: { class: true, session: true } }, student: { include: { profile: true } } },
    });
    if (!r) return Response.json({ error: "Not found" }, { status: 404 });
    if (user.role === "student" && r.studentId !== effectiveStudentId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!r.published && user.role === "student") {
      return Response.json({ error: "Result not published" }, { status: 403 });
    }
    const subjectMarks = await db.mark.findMany({
      where: { examId: r.examId, studentId: r.studentId },
      include: { subject: true },
    });
    return Response.json({ result: hydrateResult(r, subjectMarks) });
  }

  const where: Record<string, unknown> = {};
  if (effectiveStudentId) where.studentId = effectiveStudentId;
  if (examId) where.examId = examId;
  if (user.role === "student") where.published = true;

  const rows = await db.result.findMany({
    where,
    orderBy: { exam: { createdAt: "desc" } },
    include: { exam: { include: { class: true, session: true } }, student: { include: { profile: true } } },
  });

  const items: ResultView[] = [];
  for (const r of rows) {
    const subjectMarks = await db.mark.findMany({
      where: { examId: r.examId, studentId: r.studentId },
      include: { subject: true },
    });
    items.push(hydrateResult(r, subjectMarks));
  }

  return Response.json({ items });
}

function hydrateResult(r: {
  id: string; totalMarks: number; maxMarks: number; percentage: number;
  grade: string; rank: number | null; status: string; published: boolean;
  remarks: string | null;
  exam: { id: string; name: string; type: string; class: { name: string }; session: { name: string } };
  student: { profile: { name: string } };
}, subjectMarks: { subject: { name: string }; marks: number; maxMarks: number; grade: string | null }[]): ResultView {
  return {
    id: r.id,
    examName: r.exam.name,
    examType: r.exam.type,
    totalMarks: r.totalMarks,
    maxMarks: r.maxMarks,
    percentage: r.percentage,
    grade: r.grade,
    rank: r.rank,
    status: r.status,
    published: r.published,
    remarks: r.remarks,
    subjectMarks: subjectMarks.map(m => ({
      subjectName: m.subject.name,
      marks: m.marks,
      maxMarks: m.maxMarks,
      grade: m.grade ?? gradeForPercentage((m.marks / m.maxMarks) * 100).grade,
    })),
  };
}
