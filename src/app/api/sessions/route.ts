import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const sessions = await db.academicSession.findMany({ orderBy: { startDate: "desc" } });
  return Response.json({ items: sessions });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("admin");
    const { name, startDate, endDate, isActive } = await req.json();
    if (!name || !startDate || !endDate) return Response.json({ error: "Missing fields" }, { status: 400 });
    if (isActive) {
      await db.academicSession.updateMany({ data: { isActive: false } });
    }
    const session = await db.academicSession.create({
      data: { name, startDate: new Date(startDate), endDate: new Date(endDate), isActive: !!isActive },
    });
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: "admin", action: "SESSION_CREATED", entity: "session", entityId: session.id });
    return Response.json({ ok: true, id: session.id });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
