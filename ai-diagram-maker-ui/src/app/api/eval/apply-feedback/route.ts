import { NextResponse } from "next/server";
import { generateText } from "ai";
import { AIModelService } from "@/lib/server/ai-model-service";
import { PLAN_SYSTEM_PROMPT } from "@/config/plan-system-prompt";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { feedback } = await req.json();
    if (!feedback || typeof feedback !== "string") {
      return NextResponse.json({ error: "feedback is required" }, { status: 400 });
    }

    const modelInstance = AIModelService.getInstance().createModelInstance();
    const result = await generateText({
      model: modelInstance.model,
      temperature: 0.3,
      messages: [
        {
          role: "user",
          content: `You are an expert at improving AI system prompts. You will be given a system prompt for a diagram planning AI and user feedback about what needs to change. Apply the feedback and return the complete improved system prompt.

IMPORTANT: Return ONLY the raw prompt text. Do NOT wrap it in markdown code fences. Do NOT add any explanation before or after. Start directly with the first line of the prompt.

CURRENT SYSTEM PROMPT:
${PLAN_SYSTEM_PROMPT}

USER FEEDBACK:
${feedback}

Return the complete improved system prompt now:`,
        },
      ],
    });

    let updatedPrompt = result.text.trim();

    // Strip markdown code fences if model wrapped output despite instructions
    if (updatedPrompt.startsWith("```")) {
      updatedPrompt = updatedPrompt
        .replace(/^```[^\n]*\n/, "")
        .replace(/\n```$/, "")
        .trim();
    }

    return NextResponse.json({ updatedPrompt });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
