/**
 * Mock stream generator for AI SDK testing
 * Creates realistic streaming responses with tool calls
 */

import { simulateReadableStream } from "ai";
import { MockResponse } from "./mock-responses";

export interface MockStreamChunk {
  type:
    | "text-start"
    | "text-delta"
    | "text-end"
    | "tool-input-available"
    | "tool-output-available"
    | "finish";
  id?: string;
  delta?: string;
  toolCallId?: string;
  toolName?: string;
  input?: unknown;
  output?: unknown;
  finishReason?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

/** Stream usage reported when no LLM ran (welcome prompt cards, etc.) */
export const ZERO_STREAM_USAGE = {
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
} as const;

/**
 * Append UI message stream events for assistant markdown (same wire format as real chat).
 */
export function appendAssistantMarkdownStreamChunks(
  chunks: string[],
  messageId: string,
  textId: string,
  fullText: string
): void {
  chunks.push(
    `data: ${JSON.stringify({
      type: "start",
      messageId,
    })}\n\n`
  );

  chunks.push(
    `data: ${JSON.stringify({
      type: "text-start",
      id: textId,
    })}\n\n`
  );

  const words = fullText.split(" ");
  let currentChunk = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    currentChunk += (i === 0 ? "" : " ") + word;

    if (i % 4 === 0 || word.includes("```") || i === words.length - 1) {
      chunks.push(
        `data: ${JSON.stringify({
          type: "text-delta",
          id: textId,
          delta: currentChunk,
        })}\n\n`
      );
      currentChunk = "";
    }
  }

  chunks.push(
    `data: ${JSON.stringify({
      type: "text-end",
      id: textId,
    })}\n\n`
  );
}

export function appendStreamFinishStop(
  chunks: string[],
  usage: { inputTokens: number; outputTokens: number; totalTokens: number }
): void {
  chunks.push(
    `data: ${JSON.stringify({
      type: "finish",
      finishReason: "stop",
      usage,
    })}\n\n`
  );
  chunks.push(`data: [DONE]\n\n`);
}

/**
 * Generate streaming chunks from a mock response
 */
export function generateMockStreamChunks(mockResponse: MockResponse): string[] {
  const chunks: string[] = [];
  const messageId = `msg-${Date.now()}`;

  if (mockResponse.omitAssistantMarkdown && mockResponse.toolCalls?.length) {
    chunks.push(
      `data: ${JSON.stringify({
        type: "start",
        messageId,
      })}\n\n`
    );
  } else {
    const textId = `text-${Date.now()}`;
    appendAssistantMarkdownStreamChunks(
      chunks,
      messageId,
      textId,
      mockResponse.response
    );
  }

  // AI SDK v5 UI message stream expects tool-input-available / tool-output-available
  // (not legacy tool-call-* / tool-result). Otherwise useChat never builds tool-* parts.
  if (mockResponse.toolCalls) {
    for (const toolCall of mockResponse.toolCalls) {
      const toolCallId = `tool-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      const input = JSON.parse(JSON.stringify(toolCall.args)) as Record<string, unknown>;
      const output =
        toolCall.result !== undefined
          ? (JSON.parse(JSON.stringify(toolCall.result)) as Record<string, unknown>)
          : input;

      chunks.push(
        `data: ${JSON.stringify({
          type: "tool-input-available",
          toolCallId,
          toolName: toolCall.toolName,
          input,
        })}\n\n`
      );

      chunks.push(
        `data: ${JSON.stringify({
          type: "tool-output-available",
          toolCallId,
          output,
        })}\n\n`
      );
    }
  }

  const usageTextLen =
    mockResponse.omitAssistantMarkdown && mockResponse.toolCalls?.length
      ? JSON.stringify(mockResponse.toolCalls).length
      : mockResponse.response.length;

  appendStreamFinishStop(chunks, {
    inputTokens: Math.floor(Math.random() * 100) + 50,
    outputTokens: Math.max(1, Math.floor(usageTextLen / 4)),
    totalTokens:
      Math.floor(Math.random() * 100) + 50 + Math.max(1, Math.floor(usageTextLen / 4)),
  });

  return chunks;
}

export interface StreamAssistantTextOptions {
  delayMs?: number;
  initialDelayInMs?: number;
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number };
}

/**
 * Same streaming shape as {@link createMockStreamResponse}, for arbitrary assistant markdown (no tool calls).
 * Used for welcome prompt cards and any other non-LLM path that should still stream like the model.
 */
export function createStreamingResponseFromAssistantMarkdown(
  assistantMarkdown: string,
  options: StreamAssistantTextOptions = {}
): Response {
  const chunks: string[] = [];
  const messageId = `msg-${Date.now()}`;
  const textId = `text-${Date.now()}`;

  appendAssistantMarkdownStreamChunks(
    chunks,
    messageId,
    textId,
    assistantMarkdown
  );

  appendStreamFinishStop(
    chunks,
    options.usage ?? {
      inputTokens: Math.floor(Math.random() * 100) + 50,
      outputTokens: Math.floor(assistantMarkdown.length / 4),
      totalTokens:
        Math.floor(Math.random() * 100) +
        50 +
        Math.floor(assistantMarkdown.length / 4),
    }
  );

  return new Response(
    simulateReadableStream({
      initialDelayInMs: options.initialDelayInMs ?? 200,
      chunkDelayInMs: options.delayMs ?? 100,
      chunks,
    }).pipeThrough(new TextEncoderStream()),
    {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "x-vercel-ai-ui-message-stream": "v1",
      },
    }
  );
}

/**
 * Create a mock streaming response using AI SDK's simulateReadableStream
 */
export function createMockStreamResponse(mockResponse: MockResponse): Response {
  const chunks = generateMockStreamChunks(mockResponse);

  return new Response(
    simulateReadableStream({
      initialDelayInMs: 200,
      chunkDelayInMs: mockResponse.delayMs || 100,
      chunks,
    }).pipeThrough(new TextEncoderStream()),
    {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "x-vercel-ai-ui-message-stream": "v1",
      },
    }
  );
}
