import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const notifications = await db.notification.findMany({
    where: { userId: user.uid },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const unreadCount = await db.notification.count({ where: { userId: user.uid, read: false } });
  return Response.json({
    items: notifications.map(n => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      link: n.link,
      read: n.read,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { id, action } = body;
  if (action === "mark-all-read") {
    await db.notification.updateMany({ where: { userId: user.uid, read: false }, data: { read: true } });
    return Response.json({ ok: true });
  }
  if (action === "mark-read" && id) {
    await db.notification.updateMany({ where: { id, userId: user.uid }, data: { read: true } });
    return Response.json({ ok: true });
  }
  if (action === "delete-all") {
    await db.notification.deleteMany({ where: { userId: user.uid } });
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Unknown action" }, { status: 400 });
}
