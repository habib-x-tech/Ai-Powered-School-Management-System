/**
 * FaceRecognitionService — Uses z-ai-web-dev-sdk VLM for face detection.
 * 
 * Pipeline:
 *   1. Image → VLM analysis ("How many faces?")
 *   2. For enrollment: validate single face, store image
 *   3. For attendance: detect faces, compare with enrolled images using VLM
 */

import ZAI from "z-ai-web-dev-sdk";
import fs from "fs";
import path from "path";

// ---- Types ----
export interface FaceDetection {
  bbox: [number, number, number, number];
  confidence: number;
  embedding?: number[];
}

export interface FaceMatch {
  studentId: string;
  studentName: string;
  confidence: number;
  faceIndex: number;
}

export interface ProcessClassroomResult {
  detections: FaceDetection[];
  matches: FaceMatch[];
  unmatched: number;
  faceCount: number;
  description: string;
}

export type FaceProvider = "vlm" | "external" | "mock";

const MATCH_THRESHOLD = 0.7;

let zaiInstance: any = null;

async function getZAI() {
  if (zaiInstance) return zaiInstance;
  zaiInstance = await ZAI.create();
  return zaiInstance;
}

/** Read an image file and convert to base64 data URL */
function fileToDataUrl(filePath: string): string {
  const buffer = fs.readFileSync(filePath);
  const base64 = buffer.toString("base64");
  return `data:image/jpeg;base64,${base64}`;
}

/** Convert a URL path like /uploads/face-profiles/xxx.jpg to a full file path */
function urlPathToFilePath(urlPath: string): string {
  if (urlPath.startsWith("/uploads/")) {
    return path.join("/home/z/my-project", urlPath);
  }
  return urlPath;
}

export class FaceRecognitionService {
  private provider: FaceProvider;

  constructor() {
    this.provider = "vlm";
  }

  getProvider(): FaceProvider {
    return this.provider;
  }

  /**
   * Enroll a student's face — validates image has exactly one face using VLM.
   */
  async enrollStudentFace(input: {
    studentId: string;
    imageData: string; // base64 data URL
  }): Promise<{ success: boolean; embedding?: number[]; error?: string; faceCount?: number }> {
    try {
      const zai = await getZAI();

      // Use VLM to detect faces — pass the base64 data URL directly
      const response = await zai.chat.completions.createVision({
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "How many human faces are in this image? Reply with ONLY a single number (0, 1, 2, etc). No other text." },
            { type: "image_url", image_url: { url: input.imageData } },
          ],
        }],
        thinking: { type: "disabled" },
      });

      const answer = response.choices[0]?.message?.content?.trim() || "0";
      const faceCount = parseInt(answer.match(/\d+/)?.[0] || "0", 10);
      console.log(`[VLM] Enroll: detected ${faceCount} face(s) for student ${input.studentId}`);

      if (faceCount === 0) {
        return { success: false, error: "No human face detected in the uploaded image. Please upload a clear photo with a visible face." };
      }

      if (faceCount > 1) {
        return { success: false, error: `Multiple faces (${faceCount}) detected. Please upload a photo with only one person.`, faceCount };
      }

      return { success: true, embedding: [1.0] };
    } catch (e) {
      console.error("[VLM] Enroll error:", e);
      return { success: false, error: `Face processing failed: ${(e as Error).message}` };
    }
  }

  /**
   * Detect all faces in a classroom photo using VLM.
   */
  async detectFaces(imageData: string): Promise<FaceDetection[]> {
    try {
      const zai = await getZAI();

      const response = await zai.chat.completions.createVision({
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "How many human faces are in this image? Reply with ONLY a single number." },
            { type: "image_url", image_url: { url: imageData } },
          ],
        }],
        thinking: { type: "disabled" },
      });

      const answer = response.choices[0]?.message?.content?.trim() || "0";
      const faceCount = parseInt(answer.match(/\d+/)?.[0] || "0", 10);
      console.log(`[VLM] Detect: found ${faceCount} face(s) in classroom image`);

      return Array.from({ length: faceCount }, (_, i) => ({
        bbox: [0, 0, 0, 0] as [number, number, number, number],
        confidence: 0.9,
      }));
    } catch (e) {
      console.error("[VLM] Detect error:", e);
      return [];
    }
  }

  /**
   * Compare classroom photo with enrolled student photo using VLM.
   */
  async matchStudent(
    classroomImageData: string,
    enrolledImagePath: string
  ): Promise<{ isMatch: boolean; confidence: number; description: string }> {
    try {
      const zai = await getZAI();

      // Convert enrolled image path to base64 data URL
      const filePath = urlPathToFilePath(enrolledImagePath);
      let enrolledImageData: string;
      if (fs.existsSync(filePath)) {
        enrolledImageData = fileToDataUrl(filePath);
      } else {
        // If file doesn't exist, skip
        return { isMatch: false, confidence: 0, description: "Enrolled image not found" };
      }

      const response = await zai.chat.completions.createVision({
        messages: [{
          role: "user",
          content: [
            { type: "text", text: "Look at both images. Is the person in the first image (classroom photo) the same person as in the second image (student ID photo)? Reply with ONLY 'YES' or 'NO', followed by a confidence percentage. Example: 'YES 85%' or 'NO 90%'." },
            { type: "image_url", image_url: { url: classroomImageData } },
            { type: "image_url", image_url: { url: enrolledImageData } },
          ],
        }],
        thinking: { type: "disabled" },
      });

      const answer = (response.choices[0]?.message?.content || "").trim().toUpperCase();
      const isMatch = answer.startsWith("YES");
      const confidenceMatch = answer.match(/(\d+)/);
      const confidence = confidenceMatch ? parseInt(confidenceMatch[1], 10) / 100 : 0.5;

      console.log(`[VLM] Match: ${isMatch ? "MATCH" : "NO MATCH"} (confidence: ${(confidence * 100).toFixed(0)}%)`);
      return { isMatch, confidence, description: answer };
    } catch (e) {
      console.error("[VLM] Match error:", e);
      return { isMatch: false, confidence: 0, description: "Comparison failed" };
    }
  }

  /**
   * Full classroom pipeline: detect faces → compare each enrolled student's photo.
   */
  async processClassroomImage(
    imageData: string,
    gallery: { studentId: string; studentName: string; imagePath: string }[]
  ): Promise<ProcessClassroomResult> {
    // First, count faces in the classroom image
    const detections = await this.detectFaces(imageData);
    const faceCount = detections.length;

    const matches: FaceMatch[] = [];

    // Compare each enrolled student's photo with the classroom photo
    for (let i = 0; i < gallery.length; i++) {
      const entry = gallery[i];
      if (!entry.imagePath) continue;

      const result = await this.matchStudent(imageData, entry.imagePath);
      if (result.isMatch && result.confidence >= MATCH_THRESHOLD) {
        matches.push({
          studentId: entry.studentId,
          studentName: entry.studentName,
          confidence: result.confidence,
          faceIndex: i,
        });
        console.log(`[VLM] Matched: ${entry.studentName} (${(result.confidence * 100).toFixed(0)}%)`);
      }
    }

    const unmatched = Math.max(0, faceCount - matches.length);
    console.log(`[VLM] Process: ${faceCount} faces detected, ${matches.length} matched, ${unmatched} unmatched`);
    return { detections, matches, unmatched, faceCount, description: `${faceCount} faces detected, ${matches.length} students identified.` };
  }
}

export const faceRecognition = new FaceRecognitionService();
