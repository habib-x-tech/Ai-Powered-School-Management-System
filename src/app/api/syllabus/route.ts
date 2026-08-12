import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * GET /api/syllabus
 *   ?classId=...           → all syllabi for class
 *   ?studentId=...         → syllabi for the student's class
 *   ?teacherId=...         → syllabi authored by teacher
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");

  const where: Record<string, unknown> = {};
  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    where.classId = me.classId;
  } else if (user.role === "teacher") {
    const t = await db.teacher.findFirst({ where: { profileId: user.uid } });
    if (t) where.teacherId = t.id;
  }
  if (classId) where.classId = classId;

  const syllabi = await db.syllabus.findMany({
    where,
    include: {
      subject: true,
      class: true,
      teacher: { include: { profile: true } },
      chapters: { orderBy: { order: "asc" } },
    },
    orderBy: { subject: { name: "asc" } },
  });

  const items = syllabi.map(s => {
    const total = s.chapters.length;
    const completed = s.chapters.filter(c => c.status === "completed").length;
    const inProgress = s.chapters.filter(c => c.status === "in-progress").length;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
    return {
      id: s.id,
      subjectName: s.subject.name,
      className: s.class.name,
      teacherName: s.teacher?.profile.name ?? null,
      title: s.title,
      description: s.description,
      progress,
      totalChapters: total,
      completedChapters: completed,
      inProgressChapters: inProgress,
      chapters: s.chapters.map(c => ({
        id: c.id,
        title: c.title,
        description: c.description,
        status: c.status,
        plannedDate: c.plannedDate?.toISOString() ?? null,
        completedDate: c.completedDate?.toISOString() ?? null,
      })),
    };
  });
  return Response.json({ items });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const body = await req.json();
    const { classId, subjectId, title, description, chapters } = body;
    if (!classId || !subjectId || !title) return Response.json({ error: "Missing fields" }, { status: 400 });
    const teacher = user.role === "teacher"
      ? await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } })
      : null;

    const syllabus = await db.syllabus.upsert({
      where: { classId_subjectId: { classId, subjectId } },
      update: { title, description: description ?? null, teacherId: teacher?.id },
      create: {
        classId, subjectId, title,
        description: description ?? null,
        teacherId: teacher?.id,
        chapters: chapters?.length ? { create: chapters.map((c: { title: string; description?: string; plannedDate?: string }, i: number) => ({
          title: c.title,
          description: c.description ?? null,
          plannedDate: c.plannedDate ? new Date(c.plannedDate) : null,
          order: i,
          status: "not-started",
        })) } : undefined,
      },
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "SYLLabus_CREATED", entity: "syllabus", entityId: syllabus.id });
    return Response.json({ ok: true, id: syllabus.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin");
    const body = await req.json();
    const { chapterId, status, completedDate } = body;
    if (!chapterId) return Response.json({ error: "chapterId required" }, { status: 400 });
    await db.syllabusChapter.update({
      where: { id: chapterId },
      data: {
        status: status ?? undefined,
        completedDate: status === "completed" ? new Date(completedDate ?? Date.now()) : undefined,
      },
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "SYLLABUS_CHAPTER_UPDATED", entity: "syllabusChapter", entityId: chapterId, metadata: { status } });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
