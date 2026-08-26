import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { StorageService } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const bucket = (formData.get("bucket") as string | null) || "general";

    if (!file) {
      return Response.json({ error: "No file provided" }, { status: 400 });
    }

    // Generate clean unique filename
    const originalName = file.name || "upload.bin";
    const dotIndex = originalName.lastIndexOf(".");
    const ext = dotIndex !== -1 ? originalName.slice(dotIndex) : "";
    const baseName = dotIndex !== -1 ? originalName.slice(0, dotIndex) : originalName;
    const cleanBase = baseName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
    const uniqueFileName = `${cleanBase}-${Date.now()}${ext}`;

    const arrayBuffer = await file.arrayBuffer();
    const result = await StorageService.uploadFile(
      bucket,
      uniqueFileName,
      new Uint8Array(arrayBuffer),
      file.type
    );

    return Response.json({
      ok: true,
      url: result.url,
      fileName: result.fileName,
      fileType: result.fileType,
      size: result.size,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return Response.json(
      { error: (error as Error).message || "Upload failed" },
      { status: 500 }
    );
  }
}
