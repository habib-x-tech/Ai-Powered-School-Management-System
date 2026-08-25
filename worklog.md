---
Task ID: face-recognition-real
Agent: main (Super Z)
Task: Replace VLM-based face recognition with real @vladmandic/face-api using 128-dim embeddings for accurate student detection

Work Log:
- Diagnosed the issue: previous implementation used z-ai-web-dev-sdk VLM (vision language model) for face matching, which is NOT a face recognition system. VLM asks "is this the same person?" which is unreliable for biometric identification.
- Installed @vladmandic/face-api + @tensorflow/tfjs + @tensorflow/tfjs-backend-cpu + canvas (native)
- Discovered @vladmandic/face-api's Node.js entry (face-api.node.js) requires @tensorflow/tfjs-node which has native bindings that fail on Node 24
- Solution: Use the browser ESM bundle (face-api.esm.js) with patches:
  1. Replaced `this.util.TextEncoder/TextDecoder` → `globalThis.TextEncoder/TextDecoder`
  2. Injected `const __fs = require('fs')` shim for dynamic `require('fs')`
  3. Converted `export{...}` ESM syntax to `module.exports = {...` CJS syntax
  4. Saved as `face-api.cjs-shim.js` to avoid Node's ESM detection
- Verified face-api works on Node 24 with CPU backend: TinyFaceDetector + FaceLandmark68 + FaceRecognition nets all load, real photos get 0.90+ confidence detection, 128-dim descriptors generated
- Rewrote `src/services/face-recognition.ts`:
  - Lazy-loaded singletons (avoid loading face-api on every API route)
  - enrollStudentFace(): validates single face, returns real 128-dim embedding + confidence
  - detectFaces(): uses 608 input size + 0.3 score threshold for classroom group photos
  - processClassroomImage(): detects all faces, loads embeddings from gallery, matches via Euclidean distance with threshold 0.55
  - distanceToConfidence(): maps distance 0→1.0, 0.55→0.5, 1.0→0.0
- Updated `src/app/api/face/route.ts`:
  - Enrollment now stores real 128-dim embedding as JSON string (not [1.0] marker)
  - GET endpoint returns hasEmbedding + embeddingDim flags
  - Added "delete" action that also removes the image file from disk
  - Added "recompute-embeddings" action for migrating old VLM profiles to face-api
- Updated `src/app/api/attendance/route.ts`:
  - Detect path now passes pre-computed embeddings to processClassroomImage
  - Returns distance + faceIndex in matches for richer UI feedback
- Updated `next.config.ts`: serverExternalPackages for face-api, tfjs, canvas
- Enhanced `src/components/kam/modules/admin-students.tsx` face enrollment dialog:
  - Shows grid of existing enrolled photos with delete buttons
  - Displays embedding status (128d face-api ✓ vs OLD VLM ⚠)
  - "Recompute All Embeddings" button for migration
  - Multiple photo upload support (add more photos without closing dialog)
  - Photo counter and status badges
- Enhanced `src/components/kam/modules/teacher-attendance.tsx`:
  - Shows Euclidean distance (d=0.097) alongside confidence
  - Color-coded confidence: green ≥80%, lime ≥60%, amber <60%

Stage Summary:
- **Root cause fixed**: Replaced unreliable VLM-based face matching with real @vladmandic/face-api using 128-dim face descriptors and Euclidean distance matching
- **Verified end-to-end**:
  - Enrollment: 0.876 confidence, 128-dim embedding stored
  - Attendance detection: 0.981 face detection confidence, 91.2% match confidence, distance 0.097 (near-perfect match)
- **Migration path**: Old VLM profiles (embedding="[1.0]") automatically recomputed to real face-api embeddings via "Recompute All Embeddings" button — 3/3 successfully migrated in test
- **Multiple photos**: Each student can now have multiple enrolled photos; matching uses best (minimum) distance across all of them for higher accuracy
- **Threshold**: 0.55 Euclidean distance (stricter than standard 0.6) — reduces false positives while still catching true matches
- Files modified: src/services/face-recognition.ts, src/app/api/face/route.ts, src/app/api/attendance/route.ts, src/components/kam/modules/admin-students.tsx, src/components/kam/modules/teacher-attendance.tsx, next.config.ts, node_modules/@vladmandic/face-api/dist/face-api.cjs-shim.js (new patched bundle)
