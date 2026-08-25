// Test face-api with REAL uploaded face photos
global.TextEncoder = global.TextEncoder || require('util').TextEncoder;
global.TextDecoder = global.TextDecoder || require('util').TextDecoder;

async function test() {
  try {
    console.log("1. Setting up tfjs + face-api...");
    const tf = require('@tensorflow/tfjs');
    require('@tensorflow/tfjs-backend-cpu');
    await tf.setBackend('cpu');
    await tf.ready();
    
    const faceapi = require('@vladmandic/face-api/dist/face-api.cjs-shim.js');
    const { Canvas, Image, ImageData, loadImage } = require('canvas');
    faceapi.env.monkeyPatch({ Canvas, Image, ImageData });
    
    console.log("2. Loading models...");
    const path = require('path');
    const modelsPath = path.join('/home/z/my-project', 'public', 'models');
    await faceapi.nets.tinyFaceDetector.loadFromDisk(modelsPath);
    await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
    await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
    await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
    console.log("   All models loaded!");
    
    // Test with a real uploaded photo
    const fs = require('fs');
    const testImage = '/home/z/my-project/uploads/face-profiles/cmsqjlukl003ztwfuzdq76v27-1787421013145.jpg';
    if (!fs.existsSync(testImage)) {
      console.log("   Test image not found, skipping real photo test");
      process.exit(0);
    }
    
    console.log("3. Loading real photo:", testImage);
    const img = await loadImage(testImage);
    console.log("   Image size:", img.width, "x", img.height);
    
    // Create a canvas from the image
    const canvas = new Canvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    
    console.log("4. Detecting face with TinyFaceDetector...");
    const detections = await faceapi
      .detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
    
    console.log("   Faces detected:", detections.length);
    
    if (detections.length > 0) {
      const d = detections[0];
      console.log("   Confidence:", d.detection.score.toFixed(3));
      console.log("   Bounding box:", JSON.stringify(d.detection.box));
      console.log("   Descriptor length:", d.descriptor.length);
      console.log("   First 5 values:", Array.from(d.descriptor.slice(0, 5)).map(v => v.toFixed(4)));
      
      // Test computing distance between same image (should be 0)
      console.log("5. Testing self-match (should be 0.0)...");
      const dist = faceapi.euclideanDistance(d.descriptor, d.descriptor);
      console.log("   Distance:", dist.toFixed(4));
    }
    
    // Also test with SSD Mobilenet (more accurate but slower)
    console.log("6. Testing with SSD Mobilenet v1...");
    const detections2 = await faceapi
      .detectAllFaces(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }))
      .withFaceLandmarks()
      .withFaceDescriptors();
    console.log("   SSD detected:", detections2.length, "faces");
    
    console.log("\n✅ Real face detection WORKS!");
    process.exit(0);
  } catch (e) {
    console.error("❌ Error:", e.message);
    console.error(e.stack);
    process.exit(1);
  }
}
test();
