import { processChatRequest } from "@/lib/server/chat-service";
import { type CustomUIMessage } from "@/types/message-metadata";
import { type InteractionMode } from "@/lib/diagram-types";
import { normalizeDiagramLlmChoiceInput } from "@/lib/llm-model-options";

export async function POST(req: Request) {
  const {
    messages,
    diagramId,
    d2Code,
    workspaceId,
    colorTheme,
    colorMode,
    diagramType,
    returnPredefinedDiagramCode,
    welcomePromptCardId,
    interactionMode,
    llmChoice,
  }: {
    messages: CustomUIMessage[];
    diagramId?: string;
    d2Code?: string;
    workspaceId?: string;
    colorTheme?: string;
    colorMode?: "light" | "dark";
    diagramType?: string;
    returnPredefinedDiagramCode?: boolean;
    welcomePromptCardId?: string;
    interactionMode?: InteractionMode;
    llmChoice?: unknown;
  } = await req.json();

  return processChatRequest({
    messages,
    diagramId,
    d2Code,
    workspaceId,
    colorTheme,
    colorMode,
    diagramType,
    returnPredefinedDiagramCode: returnPredefinedDiagramCode === true,
    welcomePromptCardId:
      typeof welcomePromptCardId === "string" && welcomePromptCardId.trim()
        ? welcomePromptCardId.trim()
        : undefined,
    interactionMode,
    llmChoice: normalizeDiagramLlmChoiceInput(llmChoice),
  });
}
