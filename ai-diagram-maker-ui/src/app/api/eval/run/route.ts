import { NextResponse } from "next/server";
import { generateText } from "ai";
import { ChatRequestProcessor } from "@/lib/server/chat-request-processor";
import { AIModelService } from "@/lib/server/ai-model-service";
import { compileD2ServerSide } from "@/lib/server/d2-server-compiler";
import { extractD2CodeFromMarkdown } from "@/lib/diagram-utils";
import { buildGenerateFromPlanMessage } from "@/lib/plan-utils";
import { type CustomUIMessage } from "@/types/message-metadata";

export const runtime = "nodejs";
export const maxDuration = 120;

function makeUserMessage(id: string, text: string): CustomUIMessage {
  return { id, role: "user", parts: [{ type: "text", text }] };
}

function makeAssistantMessage(id: string, text: string): CustomUIMessage {
  return { id, role: "assistant", parts: [{ type: "text", text }] };
}

export async function POST(req: Request) {
  try {
    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "prompt is required" }, { status: 400 });
    }

    const modelInstance = AIModelService.getInstance().createModelInstance();

    // --- Direct path ---
    let directSvg: string | undefined;
    let directD2: string | undefined;
    let directError: string | undefined;

    try {
      const processedDirect = ChatRequestProcessor.processRequest({
        messages: [makeUserMessage("1", prompt)],
        colorMode: "light",
      });
      const directResult = await generateText({
        model: modelInstance.model,
        temperature: modelInstance.config.temperature,
        messages: [...processedDirect.systemMessages, ...processedDirect.modelMessages],
      });
      const d2 = extractD2CodeFromMarkdown(directResult.text);
      if (d2) {
        directD2 = d2;
        const compiled = await compileD2ServerSide(d2, "light");
        directSvg = compiled.svg;
        directError = compiled.error;
      } else {
        directError = "No D2 code found in response";
      }
    } catch (e) {
      directError = e instanceof Error ? e.message : String(e);
    }

    // --- Plan path: Step 1 — generate plan ---
    let planText: string | undefined;
    let planSvg: string | undefined;
    let planD2: string | undefined;
    let planError: string | undefined;

    try {
      const processedPlan = ChatRequestProcessor.processRequest({
        messages: [makeUserMessage("1", prompt)],
        interactionMode: "plan",
      });
      // No tools registered — model outputs plan as plain text
      const planResult = await generateText({
        model: modelInstance.model,
        temperature: modelInstance.config.temperature,
        messages: [...processedPlan.systemMessages, ...processedPlan.modelMessages],
      });
      planText = planResult.text;
    } catch (e) {
      planError = e instanceof Error ? e.message : String(e);
    }

    // --- Plan path: Step 2 — generate diagram from plan ---
    if (planText && !planError) {
      try {
        const generateMsg = buildGenerateFromPlanMessage(planText);
        const processedGenerate = ChatRequestProcessor.processRequest({
          messages: [
            makeUserMessage("1", prompt),
            makeAssistantMessage("2", planText),
            makeUserMessage("3", generateMsg),
          ],
          colorMode: "light",
          planContent: planText,
        });
        const generateResult = await generateText({
          model: modelInstance.model,
          temperature: modelInstance.config.temperature,
          messages: [...processedGenerate.systemMessages, ...processedGenerate.modelMessages],
        });
        const d2 = extractD2CodeFromMarkdown(generateResult.text);
        if (d2) {
          planD2 = d2;
          const compiled = await compileD2ServerSide(d2, "light");
          planSvg = compiled.svg;
          planError = compiled.error;
        } else {
          planError = "No D2 code found in response";
        }
      } catch (e) {
        planError = e instanceof Error ? e.message : String(e);
      }
    }

    return NextResponse.json({
      direct: { svg: directSvg, d2Code: directD2, error: directError },
      plan: { planText, svg: planSvg, d2Code: planD2, error: planError },
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
