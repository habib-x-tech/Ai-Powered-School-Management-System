/**
 * Universal Storage Service
 * - Local development: stores files in local filesystem (`./uploads/...`)
 * - Cloudflare production: stores files in Cloudflare R2 bucket (`env.BUCKET`)
 */

const MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

export interface StoredFile {
  data: Uint8Array | ReadableStream;
  contentType: string;
  size?: number;
}

export interface UploadResult {
  url: string;
  fileName: string;
  key: string;
  fileType: string;
  size: number;
}

function sanitizeSegment(segment: string): string {
  return segment.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function getMimeType(fileName: string, fallback = "application/octet-stream"): string {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex !== -1) {
    const ext = fileName.slice(dotIndex).toLowerCase();
    if (MIME_MAP[ext]) return MIME_MAP[ext];
  }
  return fallback;
}

export class StorageService {
  private static async getR2Bucket(): Promise<any | null> {
    try {
      const { getCloudflareContext } = await import("@opennextjs/cloudflare");
      const ctx = await getCloudflareContext({ async: true });
      if (ctx?.env && "BUCKET" in ctx.env) {
        return (ctx.env as any).BUCKET;
      }
    } catch {
      // Not in Cloudflare environment or binding not present
    }
    return null;
  }

  /**
   * Upload / Save a file to storage
   */
  static async uploadFile(
    bucket: string,
    fileName: string,
    buffer: Uint8Array | Buffer,
    contentType?: string
  ): Promise<UploadResult> {
    const safeBucket = sanitizeSegment(bucket);
    const safeFile = sanitizeSegment(fileName);
    const mime = contentType || getMimeType(safeFile);
    const key = `${safeBucket}/${safeFile}`;
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

    const r2 = await this.getR2Bucket();
    if (r2) {
      // Cloudflare R2 storage
      await r2.put(key, bytes, {
        httpMetadata: { contentType: mime },
      });
    } else {
      // Local filesystem storage
      const fs = await import("fs/promises");
      const path = await import("path");
      const dir = path.join(process.cwd(), "uploads", safeBucket);
      await fs.mkdir(dir, { recursive: true });
      const fullPath = path.join(dir, safeFile);
      await fs.writeFile(fullPath, bytes);
    }

    const fileType = mime.startsWith("image/") ? "image" : mime === "application/pdf" ? "pdf" : "document";

    return {
      url: `/uploads/${safeBucket}/${safeFile}`,
      fileName: safeFile,
      key,
      fileType,
      size: bytes.byteLength,
    };
  }

  /**
   * Retrieve a file from storage
   */
  static async getFile(bucket: string, fileName: string): Promise<StoredFile | null> {
    const safeBucket = sanitizeSegment(bucket);
    const safeFile = sanitizeSegment(fileName);
    const key = `${safeBucket}/${safeFile}`;

    const r2 = await this.getR2Bucket();
    if (r2) {
      const object = await r2.get(key);
      if (!object) return null;
      return {
        data: object.body,
        contentType: object.httpMetadata?.contentType || getMimeType(safeFile),
        size: object.size,
      };
    } else {
      try {
        const fs = await import("fs/promises");
        const path = await import("path");
        const fullPath = path.join(process.cwd(), "uploads", safeBucket, safeFile);
        const data = await fs.readFile(fullPath);
        return {
          data: new Uint8Array(data),
          contentType: getMimeType(safeFile),
          size: data.byteLength,
        };
      } catch {
        return null;
      }
    }
  }

  /**
   * Delete a file from storage
   */
  static async deleteFile(bucket: string, fileName: string): Promise<boolean> {
    const safeBucket = sanitizeSegment(bucket);
    const safeFile = sanitizeSegment(fileName);
    const key = `${safeBucket}/${safeFile}`;

    const r2 = await this.getR2Bucket();
    if (r2) {
      await r2.delete(key);
      return true;
    } else {
      try {
        const fs = await import("fs/promises");
        const path = await import("path");
        const fullPath = path.join(process.cwd(), "uploads", safeBucket, safeFile);
        await fs.unlink(fullPath);
        return true;
      } catch {
        return false;
      }
    }
  }
}
