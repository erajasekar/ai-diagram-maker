/**
 * AI Model Service
 * 
 * Handles AI model configuration, validation, and instance creation.
 * Supports both Anthropic and OpenAI providers with proper error handling.
 */

import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { config } from "@/lib/config";
import type { DiagramLlmChoice } from "@/lib/llm-model-options";

export type AIProvider = 'anthropic' | 'openai';

export interface ModelConfig {
  provider: AIProvider;
  temperature: number;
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
   * Get model configuration from centralized config
   */
  public getModelConfig(): ModelConfig {
    if (this.modelConfig) {
      return this.modelConfig;
    }

    const aiConfig = config.ai;
    
    this.modelConfig = {
      provider: aiConfig.provider,
      temperature: aiConfig.temperature,
      anthropicModel: aiConfig.anthropic.model,
      openaiModel: aiConfig.openai.model,
      anthropicApiKey: aiConfig.anthropic.apiKey,
      openaiApiKey: aiConfig.openai.apiKey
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
   * Create model instance based on configuration, optionally overriding provider/model per request.
   */
  public createModelInstance(choice?: DiagramLlmChoice | null): ModelInstance {
    const base = this.getModelConfig();
    const provider = choice?.provider ?? base.provider;
    const anthropicModel =
      choice?.provider === "anthropic" ? choice.modelId : base.anthropicModel;
    const openaiModel =
      choice?.provider === "openai" ? choice.modelId : base.openaiModel;

    const effective: ModelConfig = {
      ...base,
      provider,
      anthropicModel,
      openaiModel,
    };

    this.validateApiKeys(effective);

    const model =
      provider === "openai"
        ? openai(effective.openaiModel)
        : anthropic(effective.anthropicModel);

    return { model, config: effective };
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
