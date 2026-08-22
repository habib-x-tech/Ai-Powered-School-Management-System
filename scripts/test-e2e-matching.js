// End-to-end test: enroll two different students, then match a classroom photo
global.TextEncoder = global.TextEncoder || require('util').TextEncoder;
global.TextDecoder = global.TextDecoder || require('util').TextDecoder;

async function e2e() {
  try {
    console.log("=== Setting up face-api ===");
    const tf = require('@tensorflow/tfjs');
    require('@tensorflow/tfjs-backend-cpu');
    await tf.setBackend('cpu');
    await tf.ready();
    
    const faceapi = require('@vladmandic/face-api/dist/face-api.cjs-shim.js');
    const { Canvas, Image, ImageData, loadImage } = require('canvas');
    faceapi.env.monkeyPatch({ Canvas, Image, ImageData });
    
    const path = require('path');
    const modelsPath = path.join('/home/z/my-project', 'public', 'models');
    await faceapi.nets.tinyFaceDetector.loadFromDisk(modelsPath);
    await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
    await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
    console.log("✓ Models loaded");
    
    const fs = require('fs');
    const profilesDir = '/home/z/my-project/uploads/face-profiles';
    const files = fs.readdirSync(profilesDir).filter(f => f.endsWith('.jpg'));
    console.log(`\n=== Found ${files.length} enrolled face photos ===`);
    
    if (files.length < 2) {
      console.log("Need at least 2 enrolled photos for testing");
      return;
    }
    
    // Compute embeddings for all enrolled photos
    const gallery = [];
    for (let i = 0; i < files.length; i++) {
      const filePath = path.join(profilesDir, files[i]);
      const img = await loadImage(filePath);
      const canvas = new Canvas(img.width, img.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      
      const det = await faceapi
        .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.3 }))
        .withFaceLandmarks()
        .withFaceDescriptor();
      
      if (det) {
        gallery.push({
          fileName: files[i],
          embedding: Array.from(det.descriptor),
          confidence: det.detection.score,
        });
        console.log(`  ${files[i]}: confidence=${det.detection.score.toFixed(3)}`);
      } else {
        console.log(`  ${files[i]}: NO FACE DETECTED`);
      }
    }
    
    if (gallery.length < 2) {
      console.log("\nNeed at least 2 valid embeddings for matching test");
      return;
    }
    
    // Compute pairwise distances
    console.log(`\n=== Pairwise Euclidean distances ===`);
    console.log("(0.0 = identical, <0.6 = same person, >0.6 = different person)\n");
    for (let i = 0; i < gallery.length; i++) {
      for (let j = i + 1; j < gallery.length; j++) {
        const dist = faceapi.euclideanDistance(gallery[i].embedding, gallery[j].embedding);
        const samePerson = dist < 0.6 ? "SAME PERSON" : "DIFFERENT";
        console.log(`  ${gallery[i].fileName} ↔ ${gallery[j].fileName}`);
        console.log(`    Distance: ${dist.toFixed(4)} → ${samePerson}\n`);
      }
    }
    
    // Test: use one photo as "classroom photo" and match against all gallery embeddings
    console.log("=== Simulating classroom matching ===");
    const classroomCanvas = await (async () => {
      const img = await loadImage(path.join(profilesDir, files[0]));
      const c = new Canvas(img.width, img.height);
      c.getContext('2d').drawImage(img, 0, 0);
      return c;
    })();
    
    const classroomDetections = await faceapi
      .detectAllFaces(classroomCanvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.3 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
    
    console.log(`Classroom photo has ${classroomDetections.length} face(s)`);
    
    for (let i = 0; i < classroomDetections.length; i++) {
      const faceEmb = Array.from(classroomDetections[i].descriptor);
      console.log(`\nFace ${i + 1}:`);
      let bestMatch = null;
      for (const g of gallery) {
        const dist = faceapi.euclideanDistance(faceEmb, g.embedding);
        if (!bestMatch || dist < bestMatch.dist) {
          bestMatch = { file: g.fileName, dist };
        }
        console.log(`  vs ${g.fileName}: distance=${dist.toFixed(4)} ${dist < 0.6 ? '✓ MATCH' : '✗ no match'}`);
      }
      if (bestMatch) {
        console.log(`  → BEST: ${bestMatch.file} (distance ${bestMatch.dist.toFixed(4)})`);
      }
    }
    
    console.log("\n✅ End-to-end test complete!");
    process.exit(0);
  } catch (e) {
    console.error("❌ Error:", e.message);
    console.error(e.stack);
    process.exit(1);
  }
}
e2e();
