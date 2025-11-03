/**
 * Mock Response Service
 * 
 * Handles mock responses for development and testing.
 * Provides a clean interface for mock response generation.
 */

import { findMockResponse, extractUserPrompt, getMockContext, resetMockContext } from "@/lib/mocks/mock-responses";
import { createMockStreamResponse } from "@/lib/mocks/mock-stream-generator";
import { type CustomUIMessage } from "@/types/message-metadata";
import { config } from "@/lib/config";

export interface MockResponseResult {
  response: Response;
  mockId: string;
}

export interface NonStreamingMockResult {
  text: string;
  d2Code: string | null;
  mockId: string;
}

/**
 * Mock Response Service class for handling mock responses
 */
export class MockResponseService {
  /**
   * Check if mock mode is enabled
   */
  public static isMockModeEnabled(): boolean {
    return config.features.mockResponses;
  }

  /**
   * Generate mock response for given messages (streaming)
   */
  public static async generateMockResponse(messages: CustomUIMessage[]): Promise<MockResponseResult> {
    console.log("=== MOCK MODE ENABLED (Streaming) ===");
    
    const userPrompt = extractUserPrompt(messages);
   // console.log("User prompt:", userPrompt);
    console.log("Current mock context:", getMockContext());
    
    const mockResponse = findMockResponse(userPrompt);
    console.log("Using mock response:", mockResponse.id);
    
    const response = createMockStreamResponse(mockResponse);
    
    return {
      response,
      mockId: mockResponse.id
    };
  }

  /**
   * Generate non-streaming mock response (for API endpoints)
   */
  public static generateNonStreamingMockResponse(userPrompt: string): NonStreamingMockResult {
    console.log("=== MOCK MODE ENABLED (Non-Streaming) ===");
   // console.log("User prompt:", userPrompt);
    console.log("Current mock context:", getMockContext());
    
    const mockResponse = findMockResponse(userPrompt);
    console.log("Using mock response:", mockResponse.id);
    
    // Extract D2 code from mock response
    const d2Code = this.extractD2CodeFromMock(mockResponse.response);
    
    return {
      text: mockResponse.response,
      d2Code,
      mockId: mockResponse.id
    };
  }

  /**
   * Extract D2 code from mock response text
   */
  private static extractD2CodeFromMock(response: string): string | null {
    // Try to extract from ```d2 code blocks
    const d2CodeBlockRegex = /```d2\n([\s\S]*?)```/g;
    const matches = [...response.matchAll(d2CodeBlockRegex)];
    
    if (matches.length > 0) {
      const lastMatch = matches[matches.length - 1];
      return lastMatch[1].trim();
    }

    // Fallback: try generic code blocks
    const genericCodeBlockRegex = /```\n([\s\S]*?)```/g;
    const genericMatches = [...response.matchAll(genericCodeBlockRegex)];
    
    if (genericMatches.length > 0) {
      const lastMatch = genericMatches[genericMatches.length - 1];
      return lastMatch[1].trim();
    }

    return null;
  }

  /**
   * Log mock response usage for debugging
   */
  public static logMockUsage(mockId: string, userPrompt: string): void {
    console.log("=== Mock Response Used ===");
    console.log("Mock ID:", mockId);
   // console.log("User Prompt:", userPrompt);
    console.log("Mock Context:", getMockContext());
    console.log("Timestamp:", new Date().toISOString());
  }

  /**
   * Reset mock conversation context (useful for testing)
   */
  public static resetContext(): void {
    resetMockContext();
  }

  /**
   * Get current mock context (for debugging)
   */
  public static getContext() {
    return getMockContext();
  }
}
