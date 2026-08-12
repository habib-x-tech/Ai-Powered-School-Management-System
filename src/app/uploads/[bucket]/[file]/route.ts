import { promises as fs } from "fs";
import path from "path";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".webp": "image/webp",
  ".gif": "image/gif", ".pdf": "application/pdf",
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ bucket: string; file: string }> }) {
  const { bucket, file } = await params;
  // Sanitize — no path traversal
  if (!/^[a-zA-Z0-9-_]+$/.test(bucket) || !/^[a-zA-Z0-9-_.]+$/.test(file)) {
    return new Response("Invalid path", { status: 400 });
  }
  const fullPath = path.join("/home/z/my-project", "uploads", bucket, file);
  try {
    const buf = await fs.readFile(fullPath);
    const ext = path.extname(file).toLowerCase();
    const mime = MIME[ext] ?? "application/octet-stream";
    return new Response(buf, { headers: { "Content-Type": mime, "Cache-Control": "private, max-age=3600" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
