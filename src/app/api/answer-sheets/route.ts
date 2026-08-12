import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** GET /api/answer-sheets?examId=...&teacherId=...&status=... */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const examId = url.searchParams.get("examId");
  const status = url.searchParams.get("status");

  const where: Record<string, unknown> = {};
  if (examId) where.examId = examId;
  if (status) where.status = status;
  if (user.role === "teacher") {
    const t = await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } });
    where.teacherId = t.id;
  }

  const sheets = await db.answerSheet.findMany({
    where,
    include: { exam: { include: { class: true } }, teacher: { include: { profile: true } } },
    orderBy: { submittedAt: "desc" },
  });

  return Response.json({ items: sheets.map(s => ({
    id: s.id,
    examId: s.examId,
    examName: s.exam.name,
    className: s.exam.class.name,
    teacherName: s.teacher.profile.name,
    fileUrl: s.fileUrl,
    fileName: s.fileName,
    fileType: s.fileType,
    pageCount: s.pageCount,
    status: s.status,
    totalMarks: s.totalMarks,
    remarks: s.remarks,
    submittedAt: s.submittedAt.toISOString(),
    evaluatedAt: s.evaluatedAt?.toISOString() ?? null,
  })) });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const teacher = user.role === "teacher"
      ? await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } })
      : await db.teacher.findFirst();
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });
    const body = await req.json();
    const { examId, fileUrl, fileName, fileType, pageCount, studentId } = body;
    if (!examId || !fileUrl || !fileName) return Response.json({ error: "Missing fields" }, { status: 400 });
    const sheet = await db.answerSheet.create({
      data: {
        examId,
        teacherId: teacher.id,
        fileUrl, fileName,
        fileType: fileType ?? "image",
        pageCount: Number(pageCount) || 1,
        studentId: studentId ?? null,
      },
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "ANSWER_SHEET_UPLOADED", entity: "answerSheet", entityId: sheet.id });
    return Response.json({ ok: true, id: sheet.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireRole("teacher", "admin");
    const body = await req.json();
    const { id, status, totalMarks, remarks } = body;
    if (!id) return Response.json({ error: "id required" }, { status: 400 });
    await db.answerSheet.update({
      where: { id },
      data: {
        ...(status ? { status, evaluatedAt: status === "evaluated" ? new Date() : undefined } : {}),
        ...(totalMarks !== undefined ? { totalMarks: Number(totalMarks) } : {}),
        ...(remarks !== undefined ? { remarks } : {}),
      },
    });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
