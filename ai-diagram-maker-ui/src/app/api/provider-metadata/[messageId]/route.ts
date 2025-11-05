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
    const anthropicMetadata = (metadata as any)?.anthropic;
    const cacheWriteInputTokens = 
      anthropicMetadata?.usage?.cache_creation_input_tokens || 
      anthropicMetadata?.cacheCreationInputTokens || 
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

