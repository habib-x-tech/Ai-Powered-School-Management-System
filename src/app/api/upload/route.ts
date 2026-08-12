import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

export const dynamic = "force-dynamic";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];

/**
 * POST /api/upload
 * FormData: file=<File>, bucket=<string>
 * Saves to /home/z/my-project/uploads/<bucket>/<uuid>.<ext>
 * Returns { url, fileName, fileType, fileSize }
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const bucket = (form.get("bucket") as string) || "general";
  if (!file) return Response.json({ error: "No file provided" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return Response.json({ error: "File type not allowed" }, { status: 400 });
  if (file.size > MAX_SIZE) return Response.json({ error: "File too large (max 10 MB)" }, { status: 400 });

  // Sanitize bucket name
  const safeBucket = bucket.replace(/[^a-zA-Z0-9-_]/g, "_");
  const dir = path.join("/home/z/my-project", "uploads", safeBucket);
  await fs.mkdir(dir, { recursive: true });

  const ext = file.name.split(".").pop() || "bin";
  const id = randomUUID();
  const fileName = `${id}.${ext}`;
  const fullPath = path.join(dir, fileName);

  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(fullPath, buf);

  // URL is relative so it can be served by Next.js
  const url = `/uploads/${safeBucket}/${fileName}`;
  return Response.json({
    url,
    fileName: file.name,
    fileType: file.type.startsWith("image/") ? "image" : "pdf",
    fileSize: file.size,
  });
}

/**
 * In production, replace this local-file implementation with Supabase Storage:
 *
 *   const { data, error } = await supabase.storage
 *     .from(bucket)
 *     .upload(fileName, file);
 *   const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(fileName);
 *
 * The bucket configuration (avatars, student-documents, question-papers,
 * answer-sheets, syllabus-files, notice-attachments, school-assets) should be
 * created in Supabase with appropriate RLS policies.
 */
