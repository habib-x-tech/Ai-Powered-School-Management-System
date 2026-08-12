import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const classId = url.searchParams.get("classId");
  const sectionId = url.searchParams.get("sectionId");
  const teacherId = url.searchParams.get("teacherId");

  const where: Record<string, unknown> = {};
  if (classId) where.classId = classId;
  if (sectionId) where.sectionId = sectionId;
  if (teacherId) where.teacherId = teacherId;

  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    where.classId = me.classId;
    where.sectionId = me.sectionId ?? undefined;
  }
  if (user.role === "teacher") {
    const t = await db.teacher.findFirstOrThrow({ where: { profileId: user.uid } });
    where.teacherId = t.id;
  }

  const slots = await db.timetableSlot.findMany({
    where,
    include: { subject: true, teacher: { include: { profile: true } }, class: true, section: true },
    orderBy: [{ day: "asc" }, { period: "asc" }],
  });

  const items = slots.map(s => ({
    id: s.id,
    classId: s.classId,
    className: s.class.name,
    sectionId: s.sectionId,
    sectionName: s.section?.name ?? null,
    day: s.day,
    period: s.period,
    subjectId: s.subjectId,
    subjectName: s.subject?.name ?? null,
    teacherId: s.teacherId,
    teacherName: s.teacher?.profile.name ?? null,
    room: s.room,
    startTime: s.startTime,
    endTime: s.endTime,
  }));

  return Response.json({ items });
}

export async function POST(req: NextRequest) {
  try {
    await requireRole("admin", "teacher");
    const body = await req.json();
    const { classId, sectionId, day, period, subjectId, teacherId, room, startTime, endTime } = body;
    if (!classId || !day || !period || !startTime || !endTime) {
      return Response.json({ error: "Missing fields" }, { status: 400 });
    }
    const slot = await db.timetableSlot.create({
      data: { classId, sectionId: sectionId ?? null, day, period: Number(period), subjectId: subjectId ?? null, teacherId: teacherId ?? null, room, startTime, endTime },
    });
    return Response.json({ ok: true, id: slot.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireRole("admin", "teacher");
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) return Response.json({ error: "id required" }, { status: 400 });
    await db.timetableSlot.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
