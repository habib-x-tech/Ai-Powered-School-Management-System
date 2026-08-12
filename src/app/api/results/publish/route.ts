import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { logAudit, pushNotification } from "@/lib/settings";

export const dynamic = "force-dynamic";

/** POST /api/results/publish  { examId, published } */
export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("admin", "teacher");
    const { examId, published } = await req.json();
    if (!examId) return Response.json({ error: "examId required" }, { status: 400 });
    await db.result.updateMany({ where: { examId }, data: { published: !!published } });
    if (published) {
      // Notify all students in this exam's class
      const exam = await db.exam.findUniqueOrThrow({ where: { id: examId }, select: { name: true, classId: true } });
      const students = await db.student.findMany({ where: { classId: exam.classId }, select: { profileId: true } });
      await Promise.all(students.map(s => pushNotification({
        userId: s.profileId,
        title: "Result published",
        message: `${exam.name} results are now available in your dashboard.`,
        type: "result",
        link: "results",
      })));
    }
    await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: published ? "RESULT_PUBLISHED" : "RESULT_UNPUBLISHED", entity: "exam", entityId: examId });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
