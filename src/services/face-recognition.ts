/**
 * FaceRecognitionService — pluggable abstraction for face recognition.
 *
 * Default provider: "mock" — returns deterministic mock predictions so the
 * attendance UI flow is fully functional in development without an external
 * service. To enable real recognition, set:
 *
 *   FACE_RECOGNITION_PROVIDER=external
 *   FACE_RECOGNITION_API_URL=https://your-face-api.example.com
 *   FACE_RECOGNITION_API_KEY=...
 *
 * A self-hosted model can be wired in by adding a "self-hosted" branch
 * below that calls your local inference endpoint.
 */

export interface FaceDetection {
  bbox: [number, number, number, number]; // x, y, w, h in px (image coords)
  confidence: number;
  embedding?: number[];
}

export interface FaceMatch {
  studentId: string;
  studentName: string;
  confidence: number; // 0..1
  faceIndex: number;
}

export interface ProcessClassroomResult {
  detections: FaceDetection[];
  matches: FaceMatch[];
  unmatched: number;
}

export type FaceProvider = "mock" | "external" | "self-hosted";

export class FaceRecognitionService {
  private provider: FaceProvider;
  private apiUrl?: string;
  private apiKey?: string;

  constructor() {
    this.provider = (process.env.FACE_RECOGNITION_PROVIDER as FaceProvider) || "mock";
    this.apiUrl = process.env.FACE_RECOGNITION_API_URL;
    this.apiKey = process.env.FACE_RECOGNITION_API_KEY;
  }

  isAvailable(): boolean {
    return this.provider !== "mock" || true; // mock is always available as a fallback
  }

  isEnabled(): boolean {
    return this.provider !== "mock";
  }

  getProvider(): FaceProvider {
    return this.provider;
  }

  /**
   * Enroll a student's face. Stores the image (base64 or storage URL) and,
   * when a real provider is wired, computes an embedding vector.
   */
  async enrollStudentFace(input: {
    studentId: string;
    imageData: string; // base64 data URL or remote URL
  }): Promise<{ success: boolean; embedding?: number[]; error?: string }> {
    if (this.provider === "external" && this.apiUrl) {
      try {
        const res = await fetch(`${this.apiUrl}/enroll`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
          },
          body: JSON.stringify({ student_id: input.studentId, image: input.imageData }),
        });
        if (!res.ok) return { success: false, error: `Enroll failed: ${res.status}` };
        const data = await res.json();
        return { success: true, embedding: data.embedding };
      } catch (e) {
        return { success: false, error: (e as Error).message };
      }
    }

    if (this.provider === "self-hosted") {
      // Hook for local inference server (e.g. face-api.js model server, Python FastAPI, etc.)
      // Implement when deploying a self-hosted model.
      return { success: false, error: "Self-hosted provider not configured" };
    }

    // Mock: derive a stable pseudo-embedding from the student id + image length
    const embedding = mockEmbedding(`${input.studentId}:${input.imageData.length}`);
    return { success: true, embedding };
  }

  /**
   * Detect faces in an image. Returns bounding boxes + embeddings.
   */
  async detectFaces(imageData: string): Promise<FaceDetection[]> {
    if (this.provider === "external" && this.apiUrl) {
      try {
        const res = await fetch(`${this.apiUrl}/detect`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
          },
          body: JSON.stringify({ image: imageData }),
        });
        if (!res.ok) return [];
        const data = await res.json();
        return (data.faces ?? []) as FaceDetection[];
      } catch {
        return [];
      }
    }
    // Mock: pretend 3-6 faces detected
    const n = 3 + (mockHash(imageData) % 4);
    return Array.from({ length: n }, (_, i) => ({
      bbox: [40 + i * 90, 40 + (i % 2) * 60, 80, 80] as [number, number, number, number],
      confidence: 0.78 + ((mockHash(imageData + i) % 20) / 100),
      embedding: mockEmbedding(`${imageData.length}:${i}`),
    }));
  }

  /**
   * Match a single detected face's embedding against a gallery of enrolled
   * student embeddings. Returns the closest match above threshold.
   */
  async matchFace(
    probe: number[],
    gallery: { studentId: string; studentName: string; embedding: number[] }[],
    threshold = 0.6
  ): Promise<FaceMatch | null> {
    if (this.provider === "external" && this.apiUrl) {
      try {
        const res = await fetch(`${this.apiUrl}/match`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
          },
          body: JSON.stringify({ probe, gallery }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (!data.match || data.confidence < threshold) return null;
        return {
          studentId: data.match.studentId,
          studentName: data.match.studentName,
          confidence: data.confidence,
          faceIndex: 0,
        };
      } catch {
        return null;
      }
    }
    // Mock cosine similarity
    let best: FaceMatch | null = null;
    for (const entry of gallery) {
      const sim = cosine(probe, entry.embedding);
      if (sim >= threshold && (!best || sim > best.confidence)) {
        best = {
          studentId: entry.studentId,
          studentName: entry.studentName,
          confidence: sim,
          faceIndex: 0,
        };
      }
    }
    return best;
  }

  /**
   * Process a full classroom image: detect all faces, match each against
   * the enrolled gallery, return matches with confidence scores.
   * NEVER auto-marks attendance — teacher confirmation is required.
   */
  async processClassroomImage(
    imageData: string,
    gallery: { studentId: string; studentName: string; embedding: number[] }[]
  ): Promise<ProcessClassroomResult> {
    const detections = await this.detectFaces(imageData);
    const matches: FaceMatch[] = [];
    let unmatched = 0;
    for (let i = 0; i < detections.length; i++) {
      const det = detections[i];
      if (!det.embedding) {
        unmatched++;
        continue;
      }
      const match = await this.matchFace(det.embedding, gallery);
      if (match) {
        matches.push({ ...match, faceIndex: i });
      } else {
        unmatched++;
      }
    }
    return { detections, matches, unmatched };
  }
}

function mockEmbedding(seed: string): number[] {
  const v: number[] = [];
  let h = mockHash(seed);
  for (let i = 0; i < 16; i++) {
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    v.push(((h % 1000) / 1000) * 2 - 1);
  }
  // normalize to unit length
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map(x => x / norm);
}

function mockHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function cosine(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < n; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / ((Math.sqrt(na) || 1) * (Math.sqrt(nb) || 1));
}

export const faceRecognition = new FaceRecognitionService();
