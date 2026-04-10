import { processChatRequest } from "@/lib/server/chat-service";
import { type CustomUIMessage } from "@/types/message-metadata";
import { type InteractionMode } from "@/lib/diagram-types";

export async function POST(req: Request) {
  const {
    messages,
    diagramId,
    d2Code,
    workspaceId,
    colorTheme,
    colorMode,
    diagramType,
    usePredefinedWelcomePrompt,
    interactionMode,
    planContent,
  }: {
    messages: CustomUIMessage[];
    diagramId?: string;
    d2Code?: string;
    workspaceId?: string;
    colorTheme?: string;
    colorMode?: "light" | "dark";
    diagramType?: string;
    usePredefinedWelcomePrompt?: boolean;
    interactionMode?: InteractionMode;
    planContent?: string;
  } = await req.json();

  return processChatRequest({
    messages,
    diagramId,
    d2Code,
    workspaceId,
    colorTheme,
    colorMode,
    diagramType,
    usePredefinedWelcomePrompt: usePredefinedWelcomePrompt === true,
    interactionMode,
    planContent,
  });
}
