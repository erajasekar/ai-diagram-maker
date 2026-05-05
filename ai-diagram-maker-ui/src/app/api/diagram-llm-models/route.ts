import { NextResponse } from "next/server";
import { getConfig } from "@/lib/config";
import {
  buildDiagramLlmOptionsFromEnv,
  getDefaultDiagramLlmChoice,
} from "@/lib/llm-model-options";

/**
 * Public metadata for the diagram chat LLM picker (no secrets).
 */
export async function GET() {
  try {
    const cfg = getConfig();
    const options = buildDiagramLlmOptionsFromEnv(cfg);
    const defaultChoice = getDefaultDiagramLlmChoice(cfg);
    return NextResponse.json({ options, defaultChoice });
  } catch {
    return NextResponse.json(
      { options: [], defaultChoice: null, error: "configuration_unavailable" },
      { status: 500 }
    );
  }
}
