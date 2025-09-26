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
   * Generate mock response for given messages
   */
  public static async generateMockResponse(messages: CustomUIMessage[]): Promise<MockResponseResult> {
    console.log("=== MOCK MODE ENABLED ===");
    
    const userPrompt = extractUserPrompt(messages);
    console.log("User prompt:", userPrompt);
    console.log("Current mock context:", getMockContext());
    
    const mockResponse = findMockResponse(userPrompt, messages);
    console.log("Using mock response:", mockResponse.id);
    
    const response = createMockStreamResponse(mockResponse);
    
    return {
      response,
      mockId: mockResponse.id
    };
  }

  /**
   * Log mock response usage for debugging
   */
  public static logMockUsage(mockId: string, userPrompt: string): void {
    console.log("=== Mock Response Used ===");
    console.log("Mock ID:", mockId);
    console.log("User Prompt:", userPrompt);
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
