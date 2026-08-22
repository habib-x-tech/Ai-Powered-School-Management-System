// Polyfill globals BEFORE any face-api import
const util = require('util');
global.TextEncoder = global.TextEncoder || util.TextEncoder;
global.TextDecoder = global.TextDecoder || util.TextDecoder;

// Ensure 'util' module exposes TextEncoder (some bundles look for util.TextEncoder)
const utilHack = require('util');
if (!utilHack.TextEncoder) {
  Object.defineProperty(utilHack, 'TextEncoder', { value: util.TextEncoder, writable: true, configurable: true });
  Object.defineProperty(utilHack, 'TextDecoder', { value: util.TextDecoder, writable: true, configurable: true });
}

async function test() {
  try {
    console.log("1. Loading tfjs...");
    const tf = require('@tensorflow/tfjs');
    require('@tensorflow/tfjs-backend-cpu');
    
    console.log("2. Setting CPU backend...");
    await tf.setBackend('cpu');
    await tf.ready();
    console.log("   Backend ready:", tf.getBackend());
    
    console.log("3. Loading canvas...");
    const { Canvas, Image, ImageData } = require('canvas');
    
    console.log("4. Loading face-api (patched CJS shim)...");
    const faceapi = require('@vladmandic/face-api/dist/face-api.cjs-shim.js');
    console.log("   face-api loaded, version:", faceapi.version || "unknown");
    
    console.log("5. Monkey-patching canvas...");
    faceapi.env.monkeyPatch({ Canvas, Image, ImageData });
    
    console.log("6. Loading models from disk...");
    const path = require('path');
    const modelsPath = path.join('/home/z/my-project', 'public', 'models');
    await faceapi.nets.tinyFaceDetector.loadFromDisk(modelsPath);
    await faceapi.nets.faceLandmark68Net.loadFromDisk(modelsPath);
    await faceapi.nets.faceRecognitionNet.loadFromDisk(modelsPath);
    console.log("   Models loaded!");
    
    console.log("7. Creating test image...");
    const canvas = new Canvas(200, 200);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f5deb3';
    ctx.fillRect(0, 0, 200, 200);
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.arc(100, 100, 60, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(80, 90, 5, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(120, 90, 5, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.arc(100, 120, 15, 0, Math.PI); ctx.stroke();
    
    console.log("8. Running detection...");
    const detections = await faceapi.detectAllFaces(canvas, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.3 }));
    console.log("   Faces detected:", detections.length);
    
    console.log("\n✅ face-api FULLY WORKS on Node 24 with CPU backend!");
    process.exit(0);
  } catch (e) {
    console.error("❌ Error:", e.message);
    console.error(e.stack);
    process.exit(1);
  }
}
test();
