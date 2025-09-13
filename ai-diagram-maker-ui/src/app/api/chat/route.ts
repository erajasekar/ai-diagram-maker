import { processChatRequest } from "@/lib/server/chat-service";
import { type CustomUIMessage } from "@/types/message-metadata";

export async function POST(req: Request) {
  const { messages, diagramRevisionId, d2Code, workspaceId }: { 
    messages: CustomUIMessage[];
    diagramRevisionId?: string; // Diagram revision ID for context
    d2Code?: string;
    workspaceId?: string;
  } = await req.json();

  // Process the chat request using the new service architecture
  return processChatRequest({
    messages,
    diagramRevisionId,
    d2Code,
    workspaceId,
  });
}
