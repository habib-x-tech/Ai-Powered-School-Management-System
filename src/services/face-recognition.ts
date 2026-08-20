/**
 * FaceRecognitionService — Real face detection and recognition using @vladmandic/face-api.
 *
 * Pipeline:
 *   1. Image → canvas/tensor
 *   2. TinyFaceDetector → bounding boxes
 *   3. FaceLandmark68 → landmarks
 *   4. FaceRecognition → 128-dim embedding
 *   5. Euclidean distance matching (threshold 0.6)
 *
 * Model weights are loaded from /public/models on first call (lazy init).
 */

import faceapi from "@vladmandic/face-api";
import { canvas, Image, ImageData } from "canvas";
import fs from "fs";
import path from "path";

// Configure face-api to use node-canvas
faceapi.env.monkeyPatch({ Canvas, Image, ImageData } as any);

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
// At 0.6, the false accept rate is ~1% and false reject rate is ~5%.
const MATCH_THRESHOLD = 0.6;

let modelsLoaded = false;

/** Lazily load model weights on first use */
async function loadModels() {
  if (modelsLoaded) return;
  const modelPath = path.join(process.cwd(), "public", "models");
  if (!fs.existsSync(modelPath)) {
    throw new Error(`Model directory not found: ${modelPath}`);
  }
  await faceapi.nets.tinyFaceDetector.loadFromDisk(modelPath);
  await faceapi.nets.faceLandmark68Net.loadFromDisk(modelPath);
  await faceapi.nets.faceRecognitionNet.loadFromDisk(modelPath);
  modelsLoaded = true;
  console.log("[FaceAPI] Models loaded successfully from", modelPath);
}

/** Convert a base64 data URL to a node-canvas Image */
function dataUrlToImage(dataUrl: string): Image {
  const base64Data = dataUrl.replace(/^data:image\/\w+;base64,/, "");
  const imgBuffer = Buffer.from(base64Data, "base64");
  const img = new Image();
  img.src = imgBuffer;
  return img;
}

export class FaceRecognitionService {
  private provider: FaceProvider;
  private apiUrl?: string;
  private apiKey?: string;

  constructor() {
    // Default to face-api (real local inference)
    this.provider = (process.env.FACE_RECOGNITION_PROVIDER as FaceProvider) || "face-api";
    this.apiUrl = process.env.FACE_RECOGNITION_API_URL;
    this.apiKey = process.env.FACE_RECOGNITION_API_KEY;
  }

  getProvider(): FaceProvider {
    return this.provider;
  }

  /**
   * Enroll a student's face — validates image, detects exactly one face,
   * generates a 128-dim embedding.
   * Returns {success, embedding?, error?}
   */
  async enrollStudentFace(input: {
    studentId: string;
    imageData: string; // base64 data URL
  }): Promise<{ success: boolean; embedding?: number[]; error?: string; faceCount?: number }> {
    // If external provider configured, delegate
    if (this.provider === "external" && this.apiUrl) {
      return this.enrollExternal(input);
    }

    try {
      await loadModels();
      const img = dataUrlToImage(input.imageData);

      // Detect all faces with landmarks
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

      // Generate 128-dim embedding from the single face
      const embedding = Array.from(detections[0].descriptor);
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
    if (this.provider === "external" && this.apiUrl) {
      return this.detectExternal(imageData);
    }

    try {
      await loadModels();
      const img = dataUrlToImage(imageData);

      const detections = await faceapi
        .detectAllFaces(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }))
        .withFaceLandmarks()
        .withFaceDescriptors();

      console.log(`[FaceAPI] Detect: found ${detections.length} face(s) in classroom image`);

      return detections.map((d, i) => {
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
    if (this.provider === "external" && this.apiUrl) {
      return this.matchExternal(probe, gallery, threshold);
    }

    if (gallery.length === 0) return null;

    let bestMatch: FaceMatch | null = null;
    let bestDistance = Infinity;

    for (const entry of gallery) {
      const distance = euclideanDistance(probe, entry.embedding);
      // Convert distance to confidence: 0 distance = 1.0 confidence, threshold distance = 0.0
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

  // ---- External provider (optional, for future use) ----

  private async enrollExternal(input: { studentId: string; imageData: string }): Promise<{ success: boolean; embedding?: number[]; error?: string }> {
    try {
      const res = await fetch(`${this.apiUrl}/enroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}) },
        body: JSON.stringify({ student_id: input.studentId, image: input.imageData }),
      });
      if (!res.ok) return { success: false, error: `External enroll failed: ${res.status}` };
      const data = await res.json();
      return { success: true, embedding: data.embedding };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  }

  private async detectExternal(imageData: string): Promise<FaceDetection[]> {
    try {
      const res = await fetch(`${this.apiUrl}/detect`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}) },
        body: JSON.stringify({ image: imageData }),
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.faces ?? []) as FaceDetection[];
    } catch {
      return [];
    }
  }

  private async matchExternal(
    probe: number[],
    gallery: { studentId: string; studentName: string; embedding: number[] }[],
    threshold: number
  ): Promise<FaceMatch | null> {
    try {
      const res = await fetch(`${this.apiUrl}/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}) },
        body: JSON.stringify({ probe, gallery, threshold }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data.match || data.confidence < threshold) return null;
      return { studentId: data.match.studentId, studentName: data.match.studentName, confidence: data.confidence, faceIndex: 0 };
    } catch {
      return null;
    }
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
