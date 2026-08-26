import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");
  const examId = url.searchParams.get("id");

  if (examId) {
    const exam = await db.exam.findUnique({
      where: { id: examId },
      include: {
        class: true,
        session: true,
        schedules: { include: { subject: true } },
        _count: { select: { marks: true, results: true } },
      },
    });
    if (!exam) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ exam: {
      id: exam.id,
      name: exam.name,
      type: exam.type,
      classId: exam.classId,
      className: exam.class.name,
      sessionId: exam.sessionId,
      sessionName: exam.session.name,
      maxMarks: exam.maxMarks,
      passingMarks: exam.passingMarks,
      startDate: exam.startDate?.toISOString() ?? null,
      endDate: exam.endDate?.toISOString() ?? null,
      published: exam.published,
      createdAt: exam.createdAt.toISOString(),
      schedules: exam.schedules.map(s => ({
        id: s.id,
        subjectName: s.subject.name,
        date: s.date.toISOString(),
        startTime: s.startTime.toISOString(),
        endTime: s.endTime.toISOString(),
        room: s.room,
      })),
      marksCount: exam._count.marks,
      resultsCount: exam._count.results,
    }});
  }

  const where: Record<string, unknown> = {};
  if (classId) where.classId = classId;
  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    where.classId = me.classId;
    where.published = true;
  }

  const exams = await db.exam.findMany({
    where,
    include: { class: true, session: true, _count: { select: { marks: true } } },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({ items: exams.map(e => ({
    id: e.id,
    name: e.name,
    type: e.type,
    classId: e.classId,
    className: e.class.name,
    sessionName: e.session.name,
    maxMarks: e.maxMarks,
    passingMarks: e.passingMarks,
    startDate: e.startDate?.toISOString() ?? null,
    endDate: e.endDate?.toISOString() ?? null,
    published: e.published,
    marksCount: e._count.marks,
  })) });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const body = await req.json();
    const { name, sessionId, classId, type, maxMarks, passingMarks, startDate, endDate, schedules = [] } = body;
    if (!name || !sessionId || !classId) return Response.json({ error: "Missing fields" }, { status: 400 });

    const exam = await db.exam.create({
      data: {
        name,
        sessionId,
        classId,
        type: type ?? "unit-test",
        maxMarks: Number(maxMarks) || 100,
        passingMarks: Number(passingMarks) || 40,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        schedules: schedules.length ? {
          create: schedules.map((s: { subjectId: string; date: string; startTime: string; endTime: string; room?: string }) => ({
            subjectId: s.subjectId,
            date: new Date(s.date),
            startTime: new Date(s.startTime),
            endTime: new Date(s.endTime),
            room: s.room ?? null,
          })),
        } : undefined,
      },
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "EXAM_CREATED", entity: "exam", entityId: exam.id, metadata: { name, classId } });
    return Response.json({ ok: true, id: exam.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const body = await req.json();
    const { id, published, name, maxMarks, passingMarks } = body;
    if (!id) return Response.json({ error: "id required" }, { status: 400 });
    const data: Record<string, unknown> = {};
    if (typeof published === "boolean") data.published = published;
    if (name) data.name = name;
    if (maxMarks !== undefined) data.maxMarks = Number(maxMarks);
    if (passingMarks !== undefined) data.passingMarks = Number(passingMarks);
    await db.exam.update({ where: { id }, data });
    if (typeof published === "boolean") {
      await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: published ? "EXAM_PUBLISHED" : "EXAM_UNPUBLISHED", entity: "exam", entityId: id });
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
