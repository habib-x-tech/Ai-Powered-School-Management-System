/**
 * Patch @opennextjs/aws for Windows compatibility:
 * 1. ESM path loading (pathToFileURL)
 * 2. EPERM symlink fallback to cpSync on Windows
 */
const fs = require("fs");
const path = require("path");

function patchFileRegex(filePath, pattern, replacement) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, "utf8");
  if (pattern.test(content)) {
    content = content.replace(pattern, replacement);
    fs.writeFileSync(filePath, content, "utf8");
    console.log(`✅ Patched ${path.basename(filePath)} for Windows compatibility.`);
  }
}

// 1. Patch compileConfig.js
const compileConfigPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "@opennextjs",
  "aws",
  "dist",
  "build",
  "compileConfig.js"
);

patchFileRegex(
  compileConfigPath,
  /if\s*\(\s*process\.platform\s*===\s*["']win32["']\s*\)\s*configPath\s*=\s*`file:\/\/\$\{configPath\}`;/,
  `if (process.platform === "win32") {\n        const { pathToFileURL } = await import("node:url");\n        configPath = pathToFileURL(configPath.replace(/^file:\\/\\//, "")).href;\n    }`
);

// 2. Patch patchOriginalNextConfig.js
const patchNextConfigPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "@opennextjs",
  "aws",
  "dist",
  "build",
  "patch",
  "patches",
  "patchOriginalNextConfig.js"
);

patchFileRegex(
  patchNextConfigPath,
  /return\s*\(await\s*import\(configToImport\)\)\.default;/,
  `const { pathToFileURL } = await import("node:url");\n    return (await import(pathToFileURL(configToImport).href)).default;`
);

// 3. Patch copyTracedFiles.js for Windows symlink permission fallback
const copyTracedFilesPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "@opennextjs",
  "aws",
  "dist",
  "build",
  "copyTracedFiles.js"
);

patchFileRegex(
  copyTracedFilesPath,
  /if\s*\(symlink\)\s*\{\s*try\s*\{\s*symlinkSync\(symlink,\s*to\);\s*\}\s*catch\s*\(e\)\s*\{\s*if\s*\(e\.code\s*!==\s*["']EEXIST["']\)\s*\{\s*throw e;\s*\}\s*\}\s*\}/,
  `if (symlink) {\n            try {\n                symlinkSync(symlink, to);\n            } catch (e) {\n                if (e.code === "EPERM" || e.code === "ENOTSUP" || e.code === "EINVAL") {\n                    try {\n                        fs.cpSync(from, to, { recursive: true, dereference: true });\n                    } catch {}\n                } else if (e.code !== "EEXIST") {\n                    throw e;\n                }\n            }\n        }`
);

// 4. Patch bundle-server.js to mark native/Node-only packages as esbuild externals
//    canvas, @vladmandic/face-api, and TensorFlow use native .node binaries that
//    cannot run on Cloudflare Workers — they must never be bundled.
const bundleServerPath = path.join(
  __dirname,
  "..",
  "node_modules",
  "@opennextjs",
  "cloudflare",
  "dist",
  "cli",
  "build",
  "bundle-server.js"
);

patchFileRegex(
  bundleServerPath,
  /external:\s*\["\.\/middleware\/handler\.mjs"\]/,
  `external: [
            "./middleware/handler.mjs",
            "canvas",
            "@vladmandic/face-api",
            "@tensorflow/tfjs",
            "@tensorflow/tfjs-node",
            "@tensorflow/tfjs-backend-cpu",
            "@tensorflow/tfjs-backend-webgl",
            "@tensorflow/tfjs-converter",
            "@tensorflow/tfjs-core",
        ]`
);
