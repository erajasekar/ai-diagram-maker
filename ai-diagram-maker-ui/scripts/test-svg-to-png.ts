#!/usr/bin/env tsx

/**
 * Test script for server-side SVG to PNG conversion.
 *
 * Accepts a directory path, batch converts all SVG files in it using the same
 * server-side pipeline (svgToPngBase64), and saves PNGs to a png/ subdirectory
 * under the input directory.
 *
 * Usage:
 *   npm run test:svg-to-png -- path/to/svg-directory
 *
 * Requires BROWSERLESS_URL in .env.local or environment.
 */

import { config as loadEnv } from "dotenv";
import { join } from "path";

loadEnv({ path: join(process.cwd(), ".env.local") });

import { mkdir, readdir, readFile, stat, writeFile } from "fs/promises";
import { svgToPngBase64 } from "@/lib/server/svg-to-png";

const PNG_SUBDIR = "png";

/**
 * Normalizes SVG content for validation: strips BOM, XML declaration, and
 * leading whitespace so we can reliably check for a container SVG.
 * Accepts formats like <?xml ...?><svg ...> or <svg ...>.
 */
function normalizeSvgForValidation(content: string): string {
  let s = content.trim();
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1).trim(); // BOM
  const xmlDecl = /^\s*<\?xml\s[^?]*\?>\s*/i;
  s = s.replace(xmlDecl, "").trimStart();
  return s;
}

function printUsage() {
  console.log(`
Usage: npm run test:svg-to-png -- <directory-path>

  Reads all SVG files from the given directory and converts them to PNG.
  Output PNGs are saved to <directory-path>/png/ (subdirectory under input).

Example:
  npm run test:svg-to-png -- scripts/fixtures
`);
}

async function collectSvgPaths(dirPath: string): Promise<string[]> {
  const entries = await readdir(dirPath, { withFileTypes: true });
  const svgPaths: string[] = [];
  for (const entry of entries) {
    const fullPath = join(dirPath, entry.name);
    if (entry.isDirectory()) continue;
    if (entry.name.toLowerCase().endsWith(".svg")) {
      svgPaths.push(fullPath);
    }
  }
  return svgPaths.sort();
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error("Error: No directory path provided.\n");
    printUsage();
    process.exit(1);
  }

  const inputDir = args[0];
  let inputDirResolved: string;
  try {
    const s = await stat(inputDir);
    if (!s.isDirectory()) {
      console.error(`Error: "${inputDir}" is not a directory.\n`);
      printUsage();
      process.exit(1);
    }
    inputDirResolved = inputDir;
  } catch {
    console.error(`Error: Directory "${inputDir}" does not exist or is not accessible.\n`);
    printUsage();
    process.exit(1);
  }

  const svgPaths = await collectSvgPaths(inputDirResolved);
  if (svgPaths.length === 0) {
    console.error(`Error: No .svg files found in "${inputDirResolved}".\n`);
    process.exit(1);
  }

  const pngOutputDir = join(inputDirResolved, PNG_SUBDIR);
  await mkdir(pngOutputDir, { recursive: true });
  console.log(`📁 Input dir: ${inputDirResolved}/`);
  console.log(`📁 Output dir: ${pngOutputDir}/\n`);

  let successCount = 0;
  let failCount = 0;

  for (const svgPath of svgPaths) {
    const baseName = svgPath.replace(/^.*[/\\]/, "").replace(/\.svg$/i, "");
    const outputPath = join(pngOutputDir, `${baseName}.png`);

    try {
      const svgContent = await readFile(svgPath, "utf-8");

      if (!svgContent.trim()) {
        throw new Error("SVG file is empty");
      }

      const normalized = normalizeSvgForValidation(svgContent);
      if (!normalized.startsWith("<svg")) {
        throw new Error(
          "File does not appear to be a valid container SVG (expected <svg> element, optionally preceded by <?xml ...?>)"
        );
      }

      console.log(`Converting: ${svgPath}`);
      const pngBase64 = await svgToPngBase64(svgContent);
      const pngBuffer = Buffer.from(pngBase64, "base64");

      await writeFile(outputPath, pngBuffer);
      successCount++;
      console.log(`  ✅ Saved: ${outputPath} (${(pngBuffer.length / 1024).toFixed(1)} KB)\n`);
    } catch (err) {
      failCount++;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  ❌ Failed: ${svgPath}\n    ${msg}\n`);
    }
  }

  console.log("─".repeat(50));
  console.log(`Done: ${successCount} succeeded, ${failCount} failed`);
  process.exit(failCount > 0 ? 1 : 0);
}

main();
