import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit, pushNotification } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * GET /api/notices
 *   ?audience=all|students|teachers|parents
 *   ?classId=...
 *   For students: filter to all/class
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const audience = url.searchParams.get("audience");
  const classId = url.searchParams.get("classId");

  const where: Record<string, unknown> = {};
  if (audience) where.audience = audience;
  if (classId) where.classId = classId;

  if (user.role === "student") {
    const me = await db.student.findFirstOrThrow({ where: { profileId: user.uid } });
    where.OR = [
      { audience: "all" },
      { audience: "students" },
      { audience: "class", classId: me.classId },
    ];
    where.publishDate = { lte: new Date() };
  }

  const notices = await db.notice.findMany({
    where,
    include: { class: true },
    orderBy: [{ pinned: "desc" }, { publishDate: "desc" }],
    take: 50,
  });

  const items = notices.map(n => ({
    id: n.id,
    title: n.title,
    content: n.content,
    audience: n.audience,
    category: n.category,
    pinned: n.pinned,
    publishDate: n.publishDate.toISOString(),
    expiryDate: n.expiryDate?.toISOString() ?? null,
    authorId: n.authorId,
    attachment: n.attachment,
    className: n.class?.name ?? null,
  }));

  return Response.json({ items });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("admin", "teacher");
    const body = await req.json();
    const { title, content, audience = "all", category = "general", classId, attachment, pinned = false, expiryDate } = body;
    if (!title || !content) return Response.json({ error: "Missing fields" }, { status: 400 });
    const notice = await db.notice.create({
      data: {
        title, content, audience, category,
        classId: audience === "class" ? classId : null,
        attachment: attachment ?? null,
        pinned: !!pinned,
        publishDate: new Date(),
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        authorId: user.uid,
      },
    });

    // Notify target audience
    let targetUserIds: string[] = [];
    if (audience === "all" || audience === "students") {
      const students = await db.student.findMany({ where: classId ? { classId } : undefined, select: { profileId: true } });
      targetUserIds.push(...students.map(s => s.profileId));
    }
    if (audience === "all" || audience === "teachers") {
      const teachers = await db.teacher.findMany({ select: { profileId: true } });
      targetUserIds.push(...teachers.map(t => t.profileId));
    }
    if (audience === "parents") {
      const students = await db.student.findMany({ where: classId ? { classId } : undefined, select: { profileId: true } });
      targetUserIds.push(...students.map(s => s.profileId));
    }
    await Promise.all(targetUserIds.map(uid => pushNotification({
      userId: uid,
      title: "New notice",
      message: title,
      type: "notice",
      link: "notices",
    })));

    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "NOTICE_CREATED", entity: "notice", entityId: notice.id, metadata: { title, audience } });
    return Response.json({ ok: true, id: notice.id });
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
    await db.notice.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
