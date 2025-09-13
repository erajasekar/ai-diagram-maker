/**
 * AI Model Service
 * 
 * Handles AI model configuration, validation, and instance creation.
 * Supports both Anthropic and OpenAI providers with proper error handling.
 */

import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";

export type AIProvider = 'anthropic' | 'openai';

export interface ModelConfig {
  provider: AIProvider;
  anthropicModel: string;
  openaiModel: string;
  anthropicApiKey?: string;
  openaiApiKey?: string;
}

export interface ModelInstance {
  model: ReturnType<typeof anthropic> | ReturnType<typeof openai>;
  config: ModelConfig;
}

/**
 * AI Model Service class for managing model configuration and instances
 */
export class AIModelService {
  private static instance: AIModelService;
  private modelConfig: ModelConfig | null = null;

  private constructor() {}

  /**
   * Get singleton instance of AIModelService
   */
  public static getInstance(): AIModelService {
    if (!AIModelService.instance) {
      AIModelService.instance = new AIModelService();
    }
    return AIModelService.instance;
  }

  /**
   * Get model configuration from environment variables
   */
  public getModelConfig(): ModelConfig {
    if (this.modelConfig) {
      return this.modelConfig;
    }

    const provider = (process.env.AI_PROVIDER || 'anthropic') as AIProvider;
    const anthropicModel = process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
    const openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    
    this.modelConfig = {
      provider,
      anthropicModel,
      openaiModel,
      anthropicApiKey: process.env.ANTHROPIC_API_KEY,
      openaiApiKey: process.env.OPENAI_API_KEY
    };

    return this.modelConfig;
  }

  /**
   * Validate API keys based on the configured provider
   */
  public validateApiKeys(config: ModelConfig): void {
    if (config.provider === 'anthropic' && !config.anthropicApiKey) {
      throw new Error('ANTHROPIC_API_KEY is required when using Anthropic provider');
    }
    
    if (config.provider === 'openai' && !config.openaiApiKey) {
      throw new Error('OPENAI_API_KEY is required when using OpenAI provider');
    }
  }

  /**
   * Create model instance based on configuration
   */
  public createModelInstance(): ModelInstance {
    const config = this.getModelConfig();
    this.validateApiKeys(config);
    
    const model = config.provider === 'openai' 
      ? openai(config.openaiModel)
      : anthropic(config.anthropicModel);

    return { model, config };
  }

  /**
   * Get current model name for metadata
   */
  public getCurrentModelName(): string {
    const config = this.getModelConfig();
    return config.provider === 'openai' ? config.openaiModel : config.anthropicModel;
  }

  /**
   * Reset cached configuration (useful for testing)
   */
  public resetConfig(): void {
    this.modelConfig = null;
  }
}

/**
 * Convenience function to get model service instance
 */
export function getModelService(): AIModelService {
  return AIModelService.getInstance();
}
