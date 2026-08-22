import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { faceRecognition } from "@/services/face-recognition";
import { logAudit } from "@/lib/settings";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

/**
 * GET /api/face?studentId=...
 * POST /api/face { action: "enroll", studentId, imageData }
 * POST /api/face { action: "delete", faceProfileId }
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const studentId = url.searchParams.get("studentId");
  if (!studentId) return Response.json({ error: "studentId required" }, { status: 400 });

  if (user.role === "student") {
    const me = await db.student.findFirst({ where: { profileId: user.uid } });
    if (!me || me.id !== studentId) return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const profiles = await db.faceProfile.findMany({ where: { studentId }, orderBy: { createdAt: "desc" } });
  return Response.json({ items: profiles });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin", "student");
    const body = await req.json();
    const { action } = body;

    if (action === "enroll") {
      const { studentId, imageData } = body as { studentId: string; imageData: string };
      if (!studentId || !imageData) return Response.json({ error: "Missing fields" }, { status: 400 });

      if (user.role === "student") {
        const me = await db.student.findFirst({ where: { profileId: user.uid } });
        if (!me || me.id !== studentId) return Response.json({ error: "Forbidden" }, { status: 403 });
      }

      // Call VLM-based face recognition — validates single face
      const result = await faceRecognition.enrollStudentFace({ studentId, imageData });
      if (!result.success) return Response.json({ error: result.error ?? "Enrollment failed" }, { status: 400 });

      // Save image to disk for later comparison
      const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
      const imgBuffer = Buffer.from(base64Data, "base64");
      const dir = path.join("/home/z/my-project", "uploads", "face-profiles");
      await fs.mkdir(dir, { recursive: true });
      const fileName = `${studentId}-${Date.now()}.jpg`;
      const fullPath = path.join(dir, fileName);
      await fs.writeFile(fullPath, imgBuffer);
      const imageUrl = `/uploads/face-profiles/${fileName}`;

      const profile = await db.faceProfile.create({
        data: {
          studentId,
          imageData: imageUrl, // Store path, not base64
          embedding: JSON.stringify([1.0]), // Marker for VLM-based matching
          provider: faceRecognition.getProvider(),
          isActive: true,
        },
      });
      await db.student.update({ where: { id: studentId }, data: { faceEnrolled: true } });
      await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "FACE_ENROLLED", entity: "student", entityId: studentId, metadata: { faceProfileId: profile.id, imagePath: imageUrl } });
      return Response.json({ ok: true, id: profile.id, imageUrl });
    }

    if (action === "delete") {
      const { faceProfileId } = body as { faceProfileId: string };
      const fp = await db.faceProfile.findUnique({ where: { id: faceProfileId } });
      if (!fp) return Response.json({ error: "Not found" }, { status: 404 });
      if (user.role === "student") {
        const me = await db.student.findFirst({ where: { profileId: user.uid } });
        if (!me || me.id !== fp.studentId) return Response.json({ error: "Forbidden" }, { status: 403 });
      }
      await db.faceProfile.delete({ where: { id: faceProfileId } });
      const remaining = await db.faceProfile.count({ where: { studentId: fp.studentId } });
      if (remaining === 0) {
        await db.student.update({ where: { id: fp.studentId }, data: { faceEnrolled: false } });
      }
      await logAudit({ actorId: user.uid, actorName: user.name, actorRole: user.role, action: "FACE_PROFILE_DELETED", entity: "faceProfile", entityId: faceProfileId });
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
