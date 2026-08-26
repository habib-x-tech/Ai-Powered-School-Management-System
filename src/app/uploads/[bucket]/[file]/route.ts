import { NextRequest } from "next/server";
import { StorageService } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ bucket: string; file: string }> }
) {
  const { bucket, file } = await params;

  // Basic sanitization
  if (!/^[a-zA-Z0-9-_]+$/.test(bucket) || !/^[a-zA-Z0-9-_.]+$/.test(file)) {
    return new Response("Invalid path", { status: 400 });
  }

  const stored = await StorageService.getFile(bucket, file);
  if (!stored) {
    return new Response("Not found", { status: 404 });
  }

  // Support both Uint8Array / Buffer and ReadableStream (from R2)
  const body = stored.data as BodyInit;

  return new Response(body, {
    headers: {
      "Content-Type": stored.contentType,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
