import { processChatRequest } from "@/lib/server/chat-service";
import { type CustomUIMessage } from "@/types/message-metadata";

export async function POST(req: Request) {
  const { messages, diagramId, d2Code, workspaceId }: { 
    messages: CustomUIMessage[];
    diagramId?: string;
    d2Code?: string;
    workspaceId?: string;
  } = await req.json();

  // Process the chat request using the service architecture
  return processChatRequest({
    messages,
    diagramId,
    d2Code,
    workspaceId,
  });
}
