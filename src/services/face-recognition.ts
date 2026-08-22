/**
 * FaceRecognitionService — Real face recognition using @vladmandic/face-api
 *
 * Pipeline:
 *   Enrollment:  Image → TinyFaceDetector → FaceLandmark68 → 128-dim descriptor → DB
 *   Attendance:  Classroom photo → detect ALL faces → 128-dim descriptors →
 *                match against enrolled gallery via Euclidean distance (threshold 0.6)
 *
 * Uses pure-JS tfjs CPU backend (works on Node 24, no native bindings).
 */

import fs from "fs";
import path from "path";

// Polyfill TextEncoder for face-api (required by tfjs)
if (typeof globalThis.TextEncoder === "undefined") {
  // @ts-ignore
  globalThis.TextEncoder = require("util").TextEncoder;
  globalThis.TextDecoder = require("util").TextDecoder;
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

export type FaceProvider = "face-api";

// Distance threshold: 0.6 is the standard for face recognition
// (lower = stricter, higher = more lenient)
// 0.6 = default, 0.5 = strict, 0.7 = lenient
const MATCH_THRESHOLD = 0.55;

// Lazy-loaded singletons (avoid loading face-api on every API route)
let faceapiInstance: any = null;
let tfInstance: any = null;
let canvasModule: any = null;
let modelsLoaded = false;
let loadPromise: Promise<void> | null = null;

async function loadFaceApi() {
  if (faceapiInstance && modelsLoaded) return faceapiInstance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    // 1. Load tfjs + CPU backend
    const tf = await import("@tensorflow/tfjs");
    tfInstance = tf;
    await import("@tensorflow/tfjs-backend-cpu");
    await tf.setBackend("cpu");
    await tf.ready();

    // 2. Load face-api (patched CJS shim that avoids tfjs-node native binding)
    const faceapi = require("@vladmandic/face-api/dist/face-api.cjs-shim.js");
    faceapiInstance = faceapi;

    // 3. Load canvas for Node.js
    canvasModule = require("canvas");
    faceapi.env.monkeyPatch({
      Canvas: canvasModule.Canvas,
      Image: canvasModule.Image,
      ImageData: canvasModule.ImageData,
    });

    // 4. Load model weights
    const modelsPath = path.join(process.cwd(), "public", "models");
    await faceapi.nets.tinyFaceDetector.loadFromDisk(modelsPath);
    await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
    await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
    // Optional: also load SSD Mobilenet for fallback (more accurate, slower)
    try {
      await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
    } catch {
      // SSD Mobilenet is optional
    }

    modelsLoaded = true;
    console.log("[FaceAPI] Loaded — backend:", tf.getBackend());
  })();

  return loadPromise;
}

/** Convert a base64 data URL to a canvas image */
async function dataUrlToCanvas(dataUrl: string): Promise<any> {
  const { loadImage } = canvasModule;
  const img = await loadImage(dataUrl);
  const canvas = canvasModule.createCanvas(img.width, img.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return canvas;
}

/** Convert a file path to a canvas image */
async function filePathToCanvas(filePath: string): Promise<any> {
  const { loadImage } = canvasModule;
  const img = await loadImage(filePath);
  const canvas = canvasModule.createCanvas(img.width, img.height);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  return canvas;
}

/** Compute Euclidean distance between two 128-dim descriptors */
function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/** Convert distance (0 = identical, ~1.0 = very different) to confidence (0-1) */
function distanceToConfidence(distance: number): number {
  // Map distance → confidence:
  //   distance 0.0  → confidence 1.0 (perfect match)
  //   distance 0.55 → confidence 0.5 (threshold)
  //   distance 1.0+ → confidence 0.0 (no match)
  // Linear interpolation between (0, 1) and (threshold, 0.5) and (1.0, 0)
  if (distance <= 0) return 1.0;
  if (distance >= 1.0) return 0.0;
  // Smooth curve: confidence = max(0, 1 - distance/threshold * 0.5)
  const conf = 1 - (distance / MATCH_THRESHOLD) * 0.5;
  return Math.max(0, Math.min(1, conf));
}

export class FaceRecognitionService {
  private provider: FaceProvider = "face-api";

  getProvider(): FaceProvider {
    return this.provider;
  }

  /**
   * Enroll a student's face from a base64 data URL.
   * Validates exactly one face is present, then computes a 128-dim descriptor.
   */
  async enrollStudentFace(input: {
    studentId: string;
    imageData: string; // base64 data URL
  }): Promise<{
    success: boolean;
    embedding?: number[];
    error?: string;
    faceCount?: number;
    confidence?: number;
  }> {
    try {
      await loadFaceApi();

      const canvas = await dataUrlToCanvas(input.imageData);

      // Detect faces + landmarks + descriptor in one pass
      const detections = await faceapiInstance
        .detectAllFaces(
          canvas,
          new faceapiInstance.TinyFaceDetectorOptions({
            inputSize: 416,
            scoreThreshold: 0.4,
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptors();

      console.log(
        `[FaceAPI] Enroll: detected ${detections.length} face(s) for student ${input.studentId}`
      );

      if (detections.length === 0) {
        return {
          success: false,
          error:
            "No face detected. Please upload a clear, front-facing photo with good lighting.",
          faceCount: 0,
        };
      }

      if (detections.length > 1) {
        return {
          success: false,
          error: `Multiple faces (${detections.length}) detected. Please upload a photo with only one person.`,
          faceCount: detections.length,
        };
      }

      const detection = detections[0];
      const embedding = Array.from(detection.descriptor) as number[];
      const confidence = detection.detection.score;

      console.log(
        `[FaceAPI] Enroll: success — confidence=${confidence.toFixed(3)}, dim=${embedding.length}`
      );

      return {
        success: true,
        embedding,
        confidence,
        faceCount: 1,
      };
    } catch (e) {
      console.error("[FaceAPI] Enroll error:", e);
      return {
        success: false,
        error: `Face processing failed: ${(e as Error).message}`,
      };
    }
  }

  /**
   * Detect all faces in a classroom photo and compute their descriptors.
   */
  async detectFaces(imageData: string): Promise<FaceDetection[]> {
    try {
      await loadFaceApi();

      const canvas = await dataUrlToCanvas(imageData);

      // Use TinyFaceDetector with larger input size for group photos
      const detections = await faceapiInstance
        .detectAllFaces(
          canvas,
          new faceapiInstance.TinyFaceDetectorOptions({
            inputSize: 608, // larger input for better small-face detection
            scoreThreshold: 0.3, // lower threshold for classroom photos
          })
        )
        .withFaceLandmarks()
        .withFaceDescriptors();

      console.log(
        `[FaceAPI] Detect: found ${detections.length} face(s) in classroom image`
      );

      return detections.map((d: any) => ({
        bbox: [
          d.detection.box._x,
          d.detection.box._y,
          d.detection.box._width,
          d.detection.box._height,
        ] as [number, number, number, number],
        confidence: d.detection.score,
        embedding: Array.from(d.descriptor) as number[],
      }));
    } catch (e) {
      console.error("[FaceAPI] Detect error:", e);
      return [];
    }
  }

  /**
   * Full classroom pipeline:
   *   1. Detect all faces in classroom photo → 128-dim descriptors
   *   2. For each detected face, find best matching enrolled student
   *   3. Use Euclidean distance with threshold 0.55
   */
  async processClassroomImage(
    imageData: string,
    gallery: {
      studentId: string;
      studentName: string;
      imagePath: string;
      embedding?: number[]; // pre-computed embedding (preferred)
    }[]
  ): Promise<ProcessClassroomResult> {
    try {
      await loadFaceApi();

      // Step 1: Detect all faces in classroom photo
      const detections = await this.detectFaces(imageData);
      const faceCount = detections.length;

      if (faceCount === 0) {
        return {
          detections: [],
          matches: [],
          unmatched: 0,
          faceCount: 0,
          description: "No faces detected in the classroom photo.",
        };
      }

      // Step 2: Load enrolled embeddings
      // If gallery entry has pre-computed embedding, use it. Otherwise load from disk.
      const galleryEmbeddings: {
        studentId: string;
        studentName: string;
        embeddings: number[][]; // multiple photos per student
      }[] = [];

      for (const entry of gallery) {
        const embeddings: number[][] = [];
        if (entry.embedding && entry.embedding.length === 128) {
          embeddings.push(entry.embedding);
        } else if (entry.imagePath) {
          // Try to load embedding from disk (legacy: recompute)
          try {
            const filePath = entry.imagePath.startsWith("/uploads/")
              ? path.join(process.cwd(), entry.imagePath)
              : entry.imagePath;
            if (fs.existsSync(filePath)) {
              const canvas = await filePathToCanvas(filePath);
              const det = await faceapiInstance
                .detectSingleFace(
                  canvas,
                  new faceapiInstance.TinyFaceDetectorOptions({
                    inputSize: 416,
                    scoreThreshold: 0.3,
                  })
                )
                .withFaceLandmarks()
                .withFaceDescriptor();
              if (det) {
                embeddings.push(Array.from(det.descriptor) as number[]);
              }
            }
          } catch (e) {
            console.error(
              `[FaceAPI] Failed to load embedding for ${entry.studentName}:`,
              (e as Error).message
            );
          }
        }
        if (embeddings.length > 0) {
          galleryEmbeddings.push({
            studentId: entry.studentId,
            studentName: entry.studentName,
            embeddings,
          });
        }
      }

      console.log(
        `[FaceAPI] Process: ${faceCount} faces in photo, ${galleryEmbeddings.length} enrolled students with embeddings`
      );

      // Step 3: Match each detected face to best enrolled student
      const matches: FaceMatch[] = [];
      const matchedStudentIds = new Set<string>();

      for (let i = 0; i < detections.length; i++) {
        const faceEmbedding = detections[i].embedding!;
        let bestMatch: {
          studentId: string;
          studentName: string;
          distance: number;
        } | null = null;

        for (const student of galleryEmbeddings) {
          // Skip if this student is already matched to another face
          if (matchedStudentIds.has(student.studentId)) continue;

          // Find best (minimum) distance across all enrolled photos of this student
          for (const enrolledEmbedding of student.embeddings) {
            const dist = euclideanDistance(faceEmbedding, enrolledEmbedding);
            if (!bestMatch || dist < bestMatch.distance) {
              bestMatch = {
                studentId: student.studentId,
                studentName: student.studentName,
                distance: dist,
              };
            }
          }
        }

        if (bestMatch && bestMatch.distance <= MATCH_THRESHOLD) {
          const confidence = distanceToConfidence(bestMatch.distance);
          matches.push({
            studentId: bestMatch.studentId,
            studentName: bestMatch.studentName,
            confidence,
            faceIndex: i,
            distance: bestMatch.distance,
          });
          matchedStudentIds.add(bestMatch.studentId);
          console.log(
            `[FaceAPI] Match: ${bestMatch.studentName} — distance=${bestMatch.distance.toFixed(3)} confidence=${(confidence * 100).toFixed(0)}%`
          );
        } else if (bestMatch) {
          console.log(
            `[FaceAPI] No match for face ${i + 1} — closest was ${bestMatch.studentName} at distance ${bestMatch.distance.toFixed(3)} (threshold ${MATCH_THRESHOLD})`
          );
        }
      }

      const unmatched = Math.max(0, faceCount - matches.length);
      const description = `${faceCount} face(s) detected, ${matches.length} student(s) identified, ${unmatched} unmatched.`;

      console.log(`[FaceAPI] Process complete: ${description}`);
      return { detections, matches, unmatched, faceCount, description };
    } catch (e) {
      console.error("[FaceAPI] ProcessClassroomImage error:", e);
      return {
        detections: [],
        matches: [],
        unmatched: 0,
        faceCount: 0,
        description: `Error: ${(e as Error).message}`,
      };
    }
  }
}

export const faceRecognition = new FaceRecognitionService();
