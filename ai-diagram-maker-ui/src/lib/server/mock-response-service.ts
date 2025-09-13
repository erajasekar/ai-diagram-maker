/**
 * Mock Response Service
 * 
 * Handles mock responses for development and testing.
 * Provides a clean interface for mock response generation.
 */

import { findMockResponse, extractUserPrompt } from "@/lib/mocks/mock-responses";
import { createMockStreamResponse } from "@/lib/mocks/mock-stream-generator";
import { type CustomUIMessage } from "@/types/message-metadata";

export interface MockResponseResult {
  response: Response;
  mockId: string;
}

/**
 * Mock Response Service class for handling mock responses
 */
export class MockResponseService {
  private static readonly MOCK_MODE_ENV_KEY = 'ENABLE_MOCK_RESPONSES';

  /**
   * Check if mock mode is enabled
   */
  public static isMockModeEnabled(): boolean {
    return process.env[this.MOCK_MODE_ENV_KEY] === 'true';
  }

  /**
   * Generate mock response for given messages
   */
  public static async generateMockResponse(messages: CustomUIMessage[]): Promise<MockResponseResult> {
    console.log("=== MOCK MODE ENABLED ===");
    
    const userPrompt = extractUserPrompt(messages);
    console.log("User prompt:", userPrompt);
    
    const mockResponse = findMockResponse(userPrompt);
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
    console.log("Timestamp:", new Date().toISOString());
  }
}
