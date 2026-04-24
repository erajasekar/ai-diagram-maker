import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { updatedPrompt } = await req.json();
    if (!updatedPrompt || typeof updatedPrompt !== "string") {
      return NextResponse.json({ error: "updatedPrompt is required" }, { status: 400 });
    }

    // Escape backticks and template literal expressions so the string is safe to embed
    const escaped = updatedPrompt
      .replace(/\\/g, "\\\\")
      .replace(/`/g, "\\`")
      .replace(/\$\{/g, "\\${");

    const fileContent = `export const PLAN_SYSTEM_PROMPT = \`${escaped}\`;\n`;
    const filePath = path.join(process.cwd(), "src", "config", "plan-system-prompt.ts");

    await fs.writeFile(filePath, fileContent, "utf-8");

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e) }, { status: 500 });
  }
}
