import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** GET /api/answer-sheets?examId=...&studentId=...&status=... */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const examId = url.searchParams.get("examId");
  const studentId = url.searchParams.get("studentId");
  const status = url.searchParams.get("status");

  const where: Record<string, unknown> = {};
  if (examId) where.examId = examId;
  if (status && status !== "all") where.status = status;
  if (studentId) where.studentId = studentId;

  if (user.role === "teacher") {
    const t = await db.teacher.findFirst({ where: { profileId: user.uid } });
    if (t) where.teacherId = t.id;
  } else if (user.role === "student") {
    const s = await db.student.findFirst({ where: { profileId: user.uid } });
    if (!s) return Response.json({ items: [] });
    where.studentId = s.id;
    where.status = "evaluated";
  }

  const sheets = await db.answerSheet.findMany({
    where,
    include: {
      exam: { include: { class: true } },
      teacher: { include: { profile: true } },
      marks: { include: { subject: true } },
    },
    orderBy: { submittedAt: "desc" },
  });

  // Fetch student profiles for sheets that have a studentId
  const studentIds = Array.from(new Set(sheets.map(s => s.studentId).filter(Boolean))) as string[];
  const students = studentIds.length > 0 ? await db.student.findMany({
    where: { id: { in: studentIds } },
    include: { profile: true, section: true },
  }) : [];
  const studentMap = new Map(students.map(s => [s.id, s]));

  return Response.json({
    items: sheets.map(s => {
      const st = s.studentId ? studentMap.get(s.studentId) : null;
      const mark = s.marks[0];
      return {
        id: s.id,
        examId: s.examId,
        examName: s.exam?.name ?? "Exam",
        classId: s.exam?.classId ?? "",
        className: s.exam?.class?.name ?? "",
        studentId: s.studentId ?? null,
        studentName: st?.profile?.name ?? (s.studentId ? "Assigned Student" : "Unassigned / Anonymous"),
        rollNumber: st?.rollNumber ?? null,
        sectionName: st?.section?.name ?? null,
        teacherName: s.teacher?.profile?.name ?? "Teacher",
        subjectId: mark?.subjectId ?? null,
        subjectName: mark?.subject?.name ?? null,
        fileUrl: s.fileUrl,
        fileName: s.fileName,
        fileType: s.fileType,
        pageCount: s.pageCount,
        status: s.status,
        totalMarks: s.totalMarks,
        remarks: s.remarks,
        submittedAt: s.submittedAt.toISOString(),
        evaluatedAt: s.evaluatedAt?.toISOString() ?? null,
      };
    })
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    let teacher: { id: string } | null = null;
    if (user.role === "teacher") {
      teacher = await db.teacher.findFirst({ where: { profileId: user.uid } });
    }
    if (!teacher) {
      teacher = await db.teacher.findFirst();
    }
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });

    const body = await req.json();
    const { examId, studentId, fileUrl, fileName, fileType, pageCount } = body;
    if (!examId || !fileUrl || !fileName) return Response.json({ error: "Missing required fields" }, { status: 400 });

    const sheet = await db.answerSheet.create({
      data: {
        examId,
        teacherId: teacher.id,
        studentId: studentId || null,
        fileUrl,
        fileName,
        fileType: fileType ?? "image",
        pageCount: Number(pageCount) || 1,
        status: "pending",
      },
    });

    await logAudit({
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      action: "ANSWER_SHEET_UPLOADED",
      entity: "answerSheet",
      entityId: sheet.id,
    });

    return Response.json({ ok: true, id: sheet.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    let teacher: { id: string } | null = null;
    if (user.role === "teacher") {
      teacher = await db.teacher.findFirst({ where: { profileId: user.uid } });
    }
    if (!teacher) {
      teacher = await db.teacher.findFirst();
    }
    if (!teacher) return Response.json({ error: "Teacher profile missing" }, { status: 400 });

    const body = await req.json();
    const { id, status, totalMarks, maxMarks, subjectId, remarks, studentId } = body;
    if (!id) return Response.json({ error: "id required" }, { status: 400 });

    const currentSheet = await db.answerSheet.findUnique({ where: { id } });
    if (!currentSheet) return Response.json({ error: "Answer sheet not found" }, { status: 404 });

    const effectiveStudentId = studentId || currentSheet.studentId;

    // Update AnswerSheet
    const updated = await db.answerSheet.update({
      where: { id },
      data: {
        ...(status ? { status, evaluatedAt: status === "evaluated" ? new Date() : undefined } : {}),
        ...(totalMarks !== undefined ? { totalMarks: Number(totalMarks) } : {}),
        ...(remarks !== undefined ? { remarks } : {}),
        ...(studentId !== undefined ? { studentId: studentId || null } : {}),
      },
    });

    // If evaluated and student + subject specified, sync to official Marks table
    if (effectiveStudentId && subjectId && totalMarks !== undefined) {
      const marksVal = Number(totalMarks);
      const maxVal = Number(maxMarks) || 100;
      const pct = (marksVal / maxVal) * 100;
      const grade = pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B+" : pct >= 60 ? "B" : pct >= 50 ? "C" : pct >= 40 ? "D" : "F";

      await db.mark.upsert({
        where: {
          examId_studentId_subjectId: {
            examId: currentSheet.examId,
            studentId: effectiveStudentId,
            subjectId,
          }
        },
        update: {
          marks: marksVal,
          maxMarks: maxVal,
          grade,
          teacherId: teacher.id,
          answerSheetId: id,
          remarks: remarks || undefined,
        },
        create: {
          examId: currentSheet.examId,
          studentId: effectiveStudentId,
          subjectId,
          teacherId: teacher.id,
          answerSheetId: id,
          marks: marksVal,
          maxMarks: maxVal,
          grade,
          remarks: remarks || undefined,
        }
      });
    }

    await logAudit({
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      action: "ANSWER_SHEET_EVALUATED",
      entity: "answerSheet",
      entityId: id,
      metadata: { status, totalMarks },
    });

    return Response.json({ ok: true, sheet: updated });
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

    await db.answerSheet.delete({ where: { id } });

    await logAudit({
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      action: "ANSWER_SHEET_DELETED",
      entity: "answerSheet",
      entityId: id,
    });

    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
