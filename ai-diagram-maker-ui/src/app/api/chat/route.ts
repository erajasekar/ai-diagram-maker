import { processChatRequest } from "@/lib/server/chat-service";
import { type CustomUIMessage } from "@/types/message-metadata";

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
  }: {
    messages: CustomUIMessage[];
    diagramId?: string;
    d2Code?: string;
    workspaceId?: string;
    colorTheme?: string;
    colorMode?: "light" | "dark";
    diagramType?: string;
    returnPredefinedDiagramCode?: boolean;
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
  });
}
