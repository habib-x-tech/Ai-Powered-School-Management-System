/**
 * FaceRecognitionService
 *
 * Provides facial recognition capabilities across environments:
 * - `face-api` (Local Node.js): Uses @vladmandic/face-api + @tensorflow/tfjs + canvas
 * - `external` (Cloudflare Workers / Production): Dispatches inference to FACE_RECOGNITION_API_URL
 * - `mock` (Testing / Fallback): Generates simulated embeddings and match scores
 */

import { StorageService } from "@/lib/storage";

// Polyfill TextEncoder for face-api if needed
if (typeof globalThis.TextEncoder === "undefined" && typeof require !== "undefined") {
  try {
    // @ts-ignore
    globalThis.TextEncoder = require("util").TextEncoder;
    // @ts-ignore
    globalThis.TextDecoder = require("util").TextDecoder;
  } catch {
    // Ignore in non-node environments
  }
}

// ---- Types ----
export interface FaceDetection {
  bbox: [number, number, number, number];
  confidence: number;
  embedding?: number[];
}

export interface FaceMatch {
  studentId: string;
  studentName: string;
  confidence: number; // 0-1, higher = better match
  faceIndex: number;
  distance: number; // euclidean distance, lower = better
}

export interface ProcessClassroomResult {
  detections: FaceDetection[];
  matches: FaceMatch[];
  unmatched: number;
  faceCount: number;
  description: string;
}

export type FaceProvider = "face-api" | "external" | "mock";

const MATCH_THRESHOLD = 0.55;

let faceapiInstance: any = null;
let tfInstance: any = null;
let canvasModule: any = null;
let modelsLoaded = false;
let loadPromise: Promise<void> | null = null;

async function loadFaceApi() {
  if (faceapiInstance && modelsLoaded) return faceapiInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      // 1. Load tfjs + CPU backend
      const tf = await import("@tensorflow/tfjs");
      tfInstance = tf;
      await import("@tensorflow/tfjs-backend-cpu");
      await tf.setBackend("cpu");
      await tf.ready();

      // 2. Load face-api shim
      const faceapi = require("@vladmandic/face-api/dist/face-api.cjs-shim.js");
      faceapiInstance = faceapi;

      // 3. Load canvas for Node.js
      canvasModule = require("canvas");
      faceapi.env.monkeyPatch({
        Canvas: canvasModule.Canvas,
        Image: canvasModule.Image,
        ImageData: canvasModule.ImageData,
      });

      // 4. Load model weights from public/models
      const path = await import("path");
      const modelsPath = path.join(process.cwd(), "public", "models");
      await faceapi.nets.tinyFaceDetector.loadFromDisk(modelsPath);
      await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
      await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
      try {
        await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
      } catch {
        // Optional
      }

      modelsLoaded = true;
    } catch (e) {
      console.warn("[FaceAPI] Native loader not available in current runtime:", (e as Error).message);
      throw e;
    }
  })();

  return loadPromise;
}

async function dataUrlToCanvas(dataUrl: string): Promise<any> {
  if (!canvasModule) throw new Error("Canvas module is not initialized");
  const { loadImage } = canvasModule;
  const img = await loadImage(dataUrl);
  const canvas = canvasModule.createCanvas(img.width, img.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return canvas;
}

function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

function distanceToConfidence(distance: number): number {
  if (distance <= 0) return 1.0;
  if (distance >= 1.0) return 0.0;
  const conf = 1 - (distance / MATCH_THRESHOLD) * 0.5;
  return Math.max(0, Math.min(1, conf));
}

export class FaceRecognitionService {
  getProvider(): FaceProvider {
    const p = (process.env.FACE_RECOGNITION_PROVIDER || "").toLowerCase();
    if (p === "external" || process.env.FACE_RECOGNITION_API_URL) return "external";
    if (p === "face-api") return "face-api";
    if (p === "mock") return "mock";
    return "face-api";
  }

  /**
   * Enroll a student's face from a base64 data URL.
   */
  async enrollStudentFace(input: {
    studentId: string;
    imageData: string;
  }): Promise<{
    success: boolean;
    error?: string;
    faceDetected?: boolean;
    embedding?: number[];
    confidence?: number;
    box?: [number, number, number, number];
  }> {
    const provider = this.getProvider();

    // 1. External inference service
    if (provider === "external" && process.env.FACE_RECOGNITION_API_URL) {
      try {
        const res = await fetch(`${process.env.FACE_RECOGNITION_API_URL}/enroll`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.FACE_RECOGNITION_API_KEY ? { "x-api-key": process.env.FACE_RECOGNITION_API_KEY } : {}),
          },
          body: JSON.stringify({ studentId: input.studentId, imageData: input.imageData }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          return { success: false, error: err.error || `External API returned HTTP ${res.status}` };
        }
        return await res.json();
      } catch (e) {
        return { success: false, error: `External inference failed: ${(e as Error).message}` };
      }
    }

    // 2. Mock provider
    if (provider === "mock") {
      const mockEmbedding = Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.5 + 1));
      return {
        success: true,
        faceDetected: true,
        embedding: mockEmbedding,
        confidence: 0.95,
        box: [50, 50, 200, 200],
      };
    }

    // 3. Local face-api provider
    try {
      await loadFaceApi();
      const canvas = await dataUrlToCanvas(input.imageData);
      const detection = await faceapiInstance
        .detectSingleFace(
          canvas,
          new faceapiInstance.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.4,
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        return {
          success: false,
          error: "No face detected in the photo. Please ensure good lighting and look directly at the camera.",
        };
      }

      const allFaces = await faceapiInstance.detectAllFaces(
        canvas,
        new faceapiInstance.TinyFaceDetectorOptions({
          inputSize: 416,
          scoreThreshold: 0.3,
        })
      );
      if (allFaces.length > 1) {
        return {
          success: false,
          error: `Multiple faces detected (${allFaces.length}). Enrollment requires exactly one face.`,
        };
      }

      const box = detection.detection.box;
      return {
        success: true,
        faceDetected: true,
        embedding: Array.from(detection.descriptor) as number[],
        confidence: detection.detection.score,
        box: [box.x, box.y, box.width, box.height],
      };
    } catch (e) {
      console.error("[FaceAPI] Enrollment error:", e);
      return {
        success: false,
        error: `Face processing failed: ${(e as Error).message}`,
      };
    }
  }

  /**
   * Process a classroom group photo and match against enrolled gallery.
   */
  async processClassroomPhoto(
    classroomPhotoBase64: string,
    gallery: {
      studentId: string;
      studentName: string;
      imagePath?: string;
      embedding?: number[];
    }[]
  ): Promise<ProcessClassroomResult> {
    const provider = this.getProvider();

    // 1. External inference service
    if (provider === "external" && process.env.FACE_RECOGNITION_API_URL) {
      try {
        const res = await fetch(`${process.env.FACE_RECOGNITION_API_URL}/process`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(process.env.FACE_RECOGNITION_API_KEY ? { "x-api-key": process.env.FACE_RECOGNITION_API_KEY } : {}),
          },
          body: JSON.stringify({ image: classroomPhotoBase64, gallery }),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch (e) {
        console.error("[FaceAPI] External inference call error:", e);
      }
    }

    // 2. Mock provider
    if (provider === "mock") {
      const detections: FaceDetection[] = gallery.slice(0, 5).map((_, i) => ({
        bbox: [100 + i * 80, 100, 60, 60],
        confidence: 0.9,
      }));
      const matches: FaceMatch[] = gallery.slice(0, 5).map((g, i) => ({
        studentId: g.studentId,
        studentName: g.studentName,
        confidence: 0.88,
        faceIndex: i,
        distance: 0.25,
      }));
      return {
        detections,
        matches,
        unmatched: 0,
        faceCount: matches.length,
        description: `Detected ${matches.length} students (mock provider).`,
      };
    }

    // 3. Local face-api provider
    try {
      await loadFaceApi();
      const canvas = await dataUrlToCanvas(classroomPhotoBase64);
      const detectionsRaw = await faceapiInstance
        .detectAllFaces(
          canvas,
          new faceapiInstance.TinyFaceDetectorOptions({
            inputSize: 512,
            scoreThreshold: 0.35,
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptors();

      const detections: FaceDetection[] = detectionsRaw.map((d: any) => ({
        bbox: [d.detection.box.x, d.detection.box.y, d.detection.box.width, d.detection.box.height],
        confidence: d.detection.score,
        embedding: Array.from(d.descriptor) as number[],
      }));

      const galleryEmbeddings: {
        studentId: string;
        studentName: string;
        embeddings: number[][];
      }[] = [];

      for (const entry of gallery) {
        const embeddings: number[][] = [];
        if (entry.embedding && entry.embedding.length === 128) {
          embeddings.push(entry.embedding);
        }
        if (embeddings.length > 0) {
          galleryEmbeddings.push({
            studentId: entry.studentId,
            studentName: entry.studentName,
            embeddings,
          });
        }
      }

      const matches: FaceMatch[] = [];
      const matchedStudentIds = new Set<string>();

      for (let i = 0; i < detections.length; i++) {
        const det = detections[i];
        if (!det.embedding) continue;

        let bestMatch: {
          studentId: string;
          studentName: string;
          distance: number;
        } | null = null;

        for (const candidate of galleryEmbeddings) {
          if (matchedStudentIds.has(candidate.studentId)) continue;
          for (const candEmb of candidate.embeddings) {
            const dist = euclideanDistance(det.embedding, candEmb);
            if (dist < MATCH_THRESHOLD) {
              if (!bestMatch || dist < bestMatch.distance) {
                bestMatch = {
                  studentId: candidate.studentId,
                  studentName: candidate.studentName,
                  distance: dist,
                };
              }
            }
          }
        }

        if (bestMatch) {
          matchedStudentIds.add(bestMatch.studentId);
          matches.push({
            studentId: bestMatch.studentId,
            studentName: bestMatch.studentName,
            confidence: distanceToConfidence(bestMatch.distance),
            faceIndex: i,
            distance: Math.round(bestMatch.distance * 1000) / 1000,
          });
        }
      }

      return {
        detections,
        matches,
        unmatched: detections.length - matches.length,
        faceCount: detections.length,
        description: `Found ${detections.length} faces, matched ${matches.length} students.`,
      };
    } catch (e) {
      console.error("[FaceAPI] Process classroom error:", e);
      return {
        detections: [],
        matches: [],
        unmatched: 0,
        faceCount: 0,
        description: `Error: ${(e as Error).message}`,
      };
    }
  }

  async processClassroomImage(
    classroomPhotoBase64: string,
    gallery: {
      studentId: string;
      studentName: string;
      imagePath?: string;
      embedding?: number[];
    }[]
  ): Promise<ProcessClassroomResult> {
    return this.processClassroomPhoto(classroomPhotoBase64, gallery);
  }

  async deleteStudentFaces(_studentId: string): Promise<boolean> {
    return true;
  }
}

export const faceRecognition = new FaceRecognitionService();
