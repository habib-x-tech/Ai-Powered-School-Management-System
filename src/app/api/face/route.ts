import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, requireRole } from "@/lib/auth";
import { faceRecognition } from "@/services/face-recognition";
import { logAudit } from "@/lib/settings";
import { StorageService } from "@/lib/storage";

export const dynamic = "force-dynamic";

/**
 * GET /api/face?studentId=...
 *   → returns all face profiles for a student (including embedding status)
 *
 * POST /api/face { action: "enroll", studentId, imageData }
 *   → validates single face via face-api/inference, computes 128-dim embedding, stores both image + embedding
 *
 * POST /api/face { action: "delete", faceProfileId }
 *   → deletes a face profile (and its image file)
 *
 * POST /api/face { action: "recompute-embeddings" }
 *   → admin: re-process all stored face images to compute embeddings (migration helper)
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const studentId = url.searchParams.get("studentId");
  if (!studentId)
    return Response.json({ error: "studentId required" }, { status: 400 });

  if (user.role === "student") {
    const me = await db.student.findFirst({ where: { profileId: user.uid } });
    if (!me || me.id !== studentId)
      return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const profiles = await db.faceProfile.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
  });

  // Don't expose the full embedding (large), just whether it exists
  return Response.json({
    items: profiles.map((p) => ({
      id: p.id,
      imageData: p.imageData,
      provider: p.provider,
      isActive: p.isActive,
      hasEmbedding:
        !!p.embedding && p.embedding !== "[1.0]" && p.embedding.length > 20,
      embeddingDim: p.embedding && p.embedding !== "[1.0]"
        ? JSON.parse(p.embedding).length
        : 0,
      createdAt: p.createdAt,
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireRole("teacher", "admin", "student");
    const body = await req.json();
    const { action } = body;

    // ---- ENROLL ----
    if (action === "enroll") {
      const { studentId, imageData } = body as {
        studentId: string;
        imageData: string;
      };
      if (!studentId || !imageData)
        return Response.json({ error: "Missing fields" }, { status: 400 });

      if (user.role === "student") {
        const me = await db.student.findFirst({
          where: { profileId: user.uid },
        });
        if (!me || me.id !== studentId)
          return Response.json({ error: "Forbidden" }, { status: 403 });
      }

      // Step 1: Run face recognition to validate + compute real 128-dim embedding
      const result = await faceRecognition.enrollStudentFace({
        studentId,
        imageData,
      });
      if (!result.success)
        return Response.json(
          { error: result.error ?? "Enrollment failed" },
          { status: 400 }
        );

      const embedding = result.embedding!; // 128-dim number[]
      const confidence = result.confidence ?? 0;

      // Step 2: Save the image via StorageService
      const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const fileName = `${studentId}-${Date.now()}.jpg`;
      const upload = await StorageService.uploadFile("face-profiles", fileName, bytes, "image/jpeg");
      const imageUrl = upload.url;

      // Step 3: Store embedding as JSON string in FaceProfile table
      const profile = await db.faceProfile.create({
        data: {
          studentId,
          imageData: imageUrl,
          embedding: JSON.stringify(embedding), // real 128-dim descriptor
          provider: faceRecognition.getProvider(),
          isActive: true,
        },
      });

      await db.student.update({
        where: { id: studentId },
        data: { faceEnrolled: true },
      });

      await logAudit({
        actorId: user.uid,
        actorName: user.name,
        actorRole: user.role,
        action: "FACE_ENROLLED",
        entity: "student",
        entityId: studentId,
        metadata: {
          faceProfileId: profile.id,
          imagePath: imageUrl,
          confidence: confidence.toFixed(3),
          embeddingDim: embedding.length,
        },
      });

      return Response.json({
        ok: true,
        id: profile.id,
        imageUrl,
        confidence,
        embeddingDim: embedding.length,
      });
    }

    // ---- DELETE ----
    if (action === "delete") {
      const { faceProfileId } = body as { faceProfileId: string };
      const fp = await db.faceProfile.findUnique({
        where: { id: faceProfileId },
      });
      if (!fp) return Response.json({ error: "Not found" }, { status: 404 });

      if (user.role === "student") {
        const me = await db.student.findFirst({
          where: { profileId: user.uid },
        });
        if (!me || me.id !== fp.studentId)
          return Response.json({ error: "Forbidden" }, { status: 403 });
      }

      // Delete the image file too if stored in uploads
      if (fp.imageData && fp.imageData.startsWith("/uploads/face-profiles/")) {
        const fileName = fp.imageData.replace("/uploads/face-profiles/", "");
        await StorageService.deleteFile("face-profiles", fileName);
      }

      await db.faceProfile.delete({ where: { id: faceProfileId } });
      const remaining = await db.faceProfile.count({
        where: { studentId: fp.studentId },
      });
      if (remaining === 0) {
        await db.student.update({
          where: { id: fp.studentId },
          data: { faceEnrolled: false },
        });
      }
      await logAudit({
        actorId: user.uid,
        actorName: user.name,
        actorRole: user.role,
        action: "FACE_PROFILE_DELETED",
        entity: "faceProfile",
        entityId: faceProfileId,
      });
      return Response.json({ ok: true });
    }

    // ---- RECOMPUTE EMBEDDINGS (admin migration helper) ----
    if (action === "recompute-embeddings") {
      if (user.role !== "admin")
        return Response.json({ error: "Admin only" }, { status: 403 });

      const allProfiles = await db.faceProfile.findMany();
      let updated = 0;
      let failed = 0;

      for (const fp of allProfiles) {
        // Skip if already has a proper embedding
        if (fp.embedding && fp.embedding !== "[1.0]" && fp.embedding.length > 20) {
          continue;
        }

        try {
          if (!fp.imageData || !fp.imageData.startsWith("/uploads/face-profiles/")) {
            continue;
          }
          const fileName = fp.imageData.replace("/uploads/face-profiles/", "");
          const fileObj = await StorageService.getFile("face-profiles", fileName);
          if (!fileObj) continue;

          let bytes: Uint8Array;
          if (fileObj.data instanceof Uint8Array) {
            bytes = fileObj.data;
          } else {
            const reader = (fileObj.data as ReadableStream).getReader();
            const chunks: Uint8Array[] = [];
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (value) chunks.push(value);
            }
            const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
            bytes = new Uint8Array(totalLen);
            let offset = 0;
            for (const chunk of chunks) {
              bytes.set(chunk, offset);
              offset += chunk.length;
            }
          }

          let binary = "";
          for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);
          const dataUrl = `data:image/jpeg;base64,${base64}`;

          const result = await faceRecognition.enrollStudentFace({
            studentId: fp.studentId,
            imageData: dataUrl,
          });

          if (result.success && result.embedding) {
            await db.faceProfile.update({
              where: { id: fp.id },
              data: {
                embedding: JSON.stringify(result.embedding),
                provider: faceRecognition.getProvider(),
              },
            });
            updated++;
          } else {
            failed++;
          }
        } catch (e) {
          failed++;
          console.error(`[FaceAPI] Recompute error for ${fp.id}:`, e);
        }
      }

      return Response.json({
        ok: true,
        updated,
        failed,
        total: allProfiles.length,
      });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error("[Face API] Error:", e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
