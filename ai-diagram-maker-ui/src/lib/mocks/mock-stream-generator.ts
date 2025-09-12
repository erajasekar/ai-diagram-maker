/**
 * Mock stream generator for AI SDK testing
 * Creates realistic streaming responses with tool calls
 */

import { simulateReadableStream } from 'ai';
import { MockResponse } from './mock-responses';

export interface MockStreamChunk {
  type: 'text-start' | 'text-delta' | 'text-end' | 'tool-call-start' | 'tool-call-delta' | 'tool-call-end' | 'tool-result' | 'finish';
  id?: string;
  delta?: string;
  toolCallId?: string;
  toolName?: string;
  args?: Record<string, unknown>;
  result?: Record<string, unknown>;
  finishReason?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
}

/**
 * Generate streaming chunks from a mock response
 */
export function generateMockStreamChunks(mockResponse: MockResponse): string[] {
  const chunks: string[] = [];
  const messageId = `msg-${Date.now()}`;
  const textId = `text-${Date.now()}`;
  
  // Start message
  chunks.push(`data: ${JSON.stringify({
    type: 'start',
    messageId
  })}\n\n`);

  // Text streaming
  chunks.push(`data: ${JSON.stringify({
    type: 'text-start',
    id: textId
  })}\n\n`);

  // Split response into words for realistic streaming
  const words = mockResponse.response.split(' ');
  let currentChunk = '';
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    currentChunk += (i === 0 ? '' : ' ') + word;
    
    // Send chunk every 3-5 words or at code block boundaries
    if (i % 4 === 0 || word.includes('```') || i === words.length - 1) {
      chunks.push(`data: ${JSON.stringify({
        type: 'text-delta',
        id: textId,
        delta: currentChunk
      })}\n\n`);
      currentChunk = '';
    }
  }

  // End text
  chunks.push(`data: ${JSON.stringify({
    type: 'text-end',
    id: textId
  })}\n\n`);

  // Add tool calls if present
  if (mockResponse.toolCalls) {
    for (const toolCall of mockResponse.toolCalls) {
      const toolCallId = `tool-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Tool call start
      chunks.push(`data: ${JSON.stringify({
        type: 'tool-call-start',
        toolCallId,
        toolName: toolCall.toolName
      })}\n\n`);

      // Tool call arguments (streamed)
      const argsString = JSON.stringify(toolCall.args);
      chunks.push(`data: ${JSON.stringify({
        type: 'tool-call-delta',
        toolCallId,
        delta: argsString
      })}\n\n`);

      // Tool call end
      chunks.push(`data: ${JSON.stringify({
        type: 'tool-call-end',
        toolCallId
      })}\n\n`);

      // Tool result
      chunks.push(`data: ${JSON.stringify({
        type: 'tool-result',
        toolCallId,
        result: toolCall.result || { success: true }
      })}\n\n`);
    }
  }

  // Finish with usage stats
  chunks.push(`data: ${JSON.stringify({
    type: 'finish',
    finishReason: 'stop',
    usage: {
      inputTokens: Math.floor(Math.random() * 100) + 50,
      outputTokens: Math.floor(mockResponse.response.length / 4),
      totalTokens: Math.floor(Math.random() * 100) + 50 + Math.floor(mockResponse.response.length / 4)
    }
  })}\n\n`);

  chunks.push(`data: [DONE]\n\n`);

  return chunks;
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
      chunks
    }).pipeThrough(new TextEncoderStream()),
    {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'x-vercel-ai-ui-message-stream': 'v1',
      },
    }
  );
}
