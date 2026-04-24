import { NextResponse } from "next/server";
import { generateText } from "ai";
import { AIModelService } from "@/lib/server/ai-model-service";

export const runtime = "nodejs";

const META_PROMPT = `Generate 8 diverse test prompts for an AI diagram maker that supports flowcharts, sequence diagrams, ERDs, system architecture diagrams, and UML class diagrams.

Cover these categories (one prompt each):
1. Simple flowchart (e.g. a basic process with a few decision points)
2. Complex system architecture (multiple services, databases, caches)
3. Sequence diagram (API interaction or OAuth flow)
4. ERD (database schema with relationships)
5. Vague/ambiguous request (minimal details, unclear diagram type)
6. Specific step-by-step process flow (many distinct steps)
7. UML class diagram (OOP with inheritance/composition)
8. Multi-service microservices architecture

Each prompt should be 1-3 sentences, as a user would naturally type it.
Return ONLY a JSON array of 8 strings, no explanation, no markdown wrapping.`;

export async function GET() {
  try {
    const modelInstance = AIModelService.getInstance().createModelInstance();
    const result = await generateText({
      model: modelInstance.model,
      temperature: modelInstance.config.temperature,
      messages: [{ role: "user", content: META_PROMPT }],
    });

    let prompts: string[];
    try {
      const match = result.text.match(/\[[\s\S]*\]/);
      prompts = JSON.parse(match ? match[0] : result.text);
    } catch {
      return NextResponse.json({ error: "Failed to parse prompts from AI response", raw: result.text }, { status: 500 });
    }

    return NextResponse.json({ prompts });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
