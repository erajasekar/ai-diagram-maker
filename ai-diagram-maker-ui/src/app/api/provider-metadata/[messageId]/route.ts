import { NextRequest, NextResponse } from "next/server";
import { providerMetadataStore } from "@/lib/server/provider-metadata-store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ messageId: string }> }
) {
  try {
    const { messageId } = await context.params;
    
    if (!messageId) {
      return NextResponse.json(
        { error: "Message ID is required" },
        { status: 400 }
      );
    }

    // Get metadata from Redis (async)
    const metadata = await providerMetadataStore.get(messageId);
    
    if (!metadata) {
      return NextResponse.json(
        { error: "Provider metadata not found or expired" },
        { status: 404 }
      );
    }

    // Extract cache write tokens
    const anthropicMetadata = metadata && typeof metadata === 'object' && 'anthropic' in metadata 
      ? metadata.anthropic as Record<string, unknown> | undefined
      : undefined;
    const usage = anthropicMetadata && typeof anthropicMetadata === 'object' && 'usage' in anthropicMetadata
      ? anthropicMetadata.usage as Record<string, unknown> | undefined
      : undefined;
    const cacheWriteInputTokens = 
      (usage && typeof usage === 'object' && 'cache_creation_input_tokens' in usage 
        ? usage.cache_creation_input_tokens as number 
        : 0) ||
      (anthropicMetadata && typeof anthropicMetadata === 'object' && 'cacheCreationInputTokens' in anthropicMetadata
        ? anthropicMetadata.cacheCreationInputTokens as number
        : 0) ||
      0;

    return NextResponse.json({
      cacheWriteInputTokens,
      metadata, // Include full metadata for debugging
    });

  } catch (error) {
    console.error("Error retrieving provider metadata:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

