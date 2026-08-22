/**
 * FaceRecognitionService — Real face detection using @vladmandic/face-api.
 *
 * Key design: face-api is imported LAZYLY inside functions, not at module level.
 * This prevents the heavy TF.js initialization from breaking non-face API routes
 * (like /api/attendance?range=month) that import this service.
 *
 * Pipeline:
 *   1. Image → canvas
 *   2. TinyFaceDetector → bounding boxes
 *   3. FaceLandmark68 → landmarks
 *   4. FaceRecognition → 128-dim embedding
 *   5. Euclidean distance matching (threshold 0.6)
 */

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
  confidence: number; // 0..1 (1 = perfect match)
  faceIndex: number;
}

export interface ProcessClassroomResult {
  detections: FaceDetection[];
  matches: FaceMatch[];
  unmatched: number;
}

export type FaceProvider = "face-api" | "external" | "mock";

// Euclidean distance threshold for face matching.
// face-api.js uses 0.6 as the standard threshold (lower = stricter).
const MATCH_THRESHOLD = 0.6;

let faceapiInstance: any = null;
let modelsLoaded = false;

/** Lazily import and configure face-api + canvas on first use */
async function getFaceApi(): Promise<any> {
  if (faceapiInstance) return faceapiInstance;

  // Dynamic imports — only loaded when face recognition is actually needed
  const faceapiModule = await import("@vladmandic/face-api");
  const faceapi = faceapiModule.default || faceapiModule;

  const canvasModule = await import("canvas");
  const { Canvas, Image, ImageData } = canvasModule as any;

  // Polyfill TextEncoder/TextDecoder
  const { TextEncoder, TextDecoder } = await import("util");
  if (typeof (globalThis as any).TextEncoder === "undefined") {
    (globalThis as any).TextEncoder = TextEncoder;
  }
  if (typeof (globalThis as any).TextDecoder === "undefined") {
    (globalThis as any).TextDecoder = TextDecoder;
  }

  faceapi.env.monkeyPatch({ Canvas, Image, ImageData });
  faceapiInstance = faceapi;
  console.log("[FaceAPI] Library loaded successfully");
  return faceapi;
}

/** Lazily load model weights on first use */
async function loadModels(faceapi: any) {
  if (modelsLoaded) return;
  const modelPath = path.join(process.cwd(), "public", "models");
  if (!fs.existsSync(modelPath)) {
    throw new Error(`Model directory not found: ${modelPath}`);
  }
  await faceapi.nets.tinyFaceDetector.loadFromDisk(modelPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelPath);
  modelsLoaded = true;
  console.log("[FaceAPI] Models loaded from", modelPath);
}

/** Convert a base64 data URL to a canvas Image */
async function dataUrlToImage(dataUrl: string): Promise<any> {
  const { Image } = await import("canvas");
  const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");
  const imgBuffer = Buffer.from(base64Data, "base64");
  const img = new Image();
  img.src = imgBuffer;
  return img;
}

export class FaceRecognitionService {
  private provider: FaceProvider;

  constructor() {
    this.provider = (process.env.FACE_RECOGNITION_PROVIDER as FaceProvider) || "face-api";
  }

  getProvider(): FaceProvider {
    return this.provider;
  }

  /**
   * Enroll a student's face — validates image, detects exactly one face,
   * generates a 128-dim embedding.
   */
  async enrollStudentFace(input: {
    studentId: string;
    imageData: string;
  }): Promise<{ success: boolean; embedding?: number[]; error?: string; faceCount?: number }> {
    try {
      const faceapi = await getFaceApi();
      await loadModels(faceapi);
      const img = await dataUrlToImage(input.imageData);

      const detections = await faceapi
        .detectAllFaces(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptors();

      console.log(`[FaceAPI] Enroll: detected ${detections.length} face(s) for student ${input.studentId}`);

      if (detections.length === 0) {
        return { success: false, error: "No face detected in the uploaded image. Please upload a clear photo with a visible face." };
      }

      if (detections.length > 1) {
        return { success: false, error: `Multiple faces (${detections.length}) detected. Please upload a photo with only one person.`, faceCount: detections.length };
      }

      const embedding = Array.from(detections[0].descriptor as ArrayLike<number>);
      console.log(`[FaceAPI] Enroll: generated ${embedding.length}-dim embedding for student ${input.studentId}`);
      return { success: true, embedding };
    } catch (e) {
      console.error("[FaceAPI] Enroll error:", e);
      return { success: false, error: `Face processing failed: ${(e as Error).message}` };
    }
  }

  /**
   * Detect all faces in a classroom photo and generate embeddings.
   */
  async detectFaces(imageData: string): Promise<FaceDetection[]> {
    try {
      const faceapi = await getFaceApi();
      await loadModels(faceapi);
      const img = await dataUrlToImage(imageData);

      const detections = await faceapi
        .detectAllFaces(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }))
        .withFaceLandmarks()
        .withFaceDescriptors();

      console.log(`[FaceAPI] Detect: found ${detections.length} face(s) in classroom image`);

      return detections.map((d: any) => {
        const box = d.detection.box;
        return {
          bbox: [Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)] as [number, number, number, number],
          confidence: d.detection.score,
          embedding: Array.from(d.descriptor),
        };
      });
    } catch (e) {
      console.error("[FaceAPI] Detect error:", e);
      return [];
    }
  }

  /**
   * Match a single probe embedding against a gallery of enrolled embeddings.
   * Uses Euclidean distance with threshold 0.6.
   */
  async matchFace(
    probe: number[],
    gallery: { studentId: string; studentName: string; embedding: number[] }[],
    threshold: number = MATCH_THRESHOLD
  ): Promise<FaceMatch | null> {
    if (gallery.length === 0) return null;

    let bestMatch: FaceMatch | null = null;
    let bestDistance = Infinity;

    for (const entry of gallery) {
      const distance = euclideanDistance(probe, entry.embedding);
      const confidence = Math.max(0, 1 - (distance / threshold));
      if (distance < bestDistance) {
        bestDistance = distance;
        if (distance <= threshold) {
          bestMatch = {
            studentId: entry.studentId,
            studentName: entry.studentName,
            confidence,
            faceIndex: 0,
          };
        }
      }
    }

    if (bestMatch) {
      console.log(`[FaceAPI] Match: ${bestMatch.studentName} (distance: ${bestDistance.toFixed(3)}, confidence: ${(bestMatch.confidence * 100).toFixed(1)}%)`);
    }
    return bestMatch;
  }

  /**
   * Full classroom pipeline: detect all faces → match each → return results.
   * NEVER auto-marks attendance — teacher confirmation required.
   */
  async processClassroomImage(
    imageData: string,
    gallery: { studentId: string; studentName: string; embedding: number[] }[]
  ): Promise<ProcessClassroomResult> {
    const detections = await this.detectFaces(imageData);
    const matches: FaceMatch[] = [];
    const matchedStudentIds = new Set<string>();
    let unmatched = 0;

    for (let i = 0; i < detections.length; i++) {
      const det = detections[i];
      if (!det.embedding) {
        unmatched++;
        continue;
      }
      const match = await this.matchFace(det.embedding, gallery);
      if (match && !matchedStudentIds.has(match.studentId)) {
        matches.push({ ...match, faceIndex: i });
        matchedStudentIds.add(match.studentId);
      } else {
        unmatched++;
      }
    }

    console.log(`[FaceAPI] Process: ${detections.length} faces detected, ${matches.length} matched, ${unmatched} unmatched`);
    return { detections, matches, unmatched };
  }
}

/** Euclidean distance between two equal-length vectors */
function euclideanDistance(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export const faceRecognition = new FaceRecognitionService();
