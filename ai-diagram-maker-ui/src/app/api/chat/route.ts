import { processChatRequest } from "@/lib/server/chat-service";
import { type CustomUIMessage } from "@/types/message-metadata";

export async function POST(req: Request) {
  const { messages, diagramId, d2Code, workspaceId }: { 
    messages: CustomUIMessage[];
    diagramId?: string; // Diagram ID for context
    d2Code?: string;
    workspaceId?: string;
  } = await req.json();

  console.log('🔥 RAJA /api/chat POST - received request:', {
    messagesCount: messages?.length,
    diagramId,
    workspaceId,
    d2CodeLength: d2Code?.length
  });

  // Process the chat request using the new service architecture
  return processChatRequest({
    messages,
    diagramId,
    d2Code,
    workspaceId,
  });
}
