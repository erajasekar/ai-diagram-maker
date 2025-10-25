/**
 * Code2Prompt AI Model Service
 * 
 * Handles AI model configuration specifically for code2prompt feature.
 * Supports both Anthropic and OpenAI providers with proper error handling.
 */

import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";

export type Code2PromptAIProvider = 'anthropic' | 'openai';

export interface Code2PromptModelConfig {
  provider: Code2PromptAIProvider;
  temperature: number;
  anthropicModel: string;
  openaiModel: string;
  anthropicApiKey?: string;
  openaiApiKey?: string;
}

export interface Code2PromptModelInstance {
  model: ReturnType<typeof anthropic> | ReturnType<typeof openai>;
  config: Code2PromptModelConfig;
}

/**
 * Load code2prompt AI configuration from environment variables
 */
function loadCode2PromptModelConfig(): Code2PromptModelConfig {
  // Read from environment variables with defaults
  const provider = (process.env.CODE2PROMPT_AI_PROVIDER || 'anthropic') as Code2PromptAIProvider;
  const temperature = parseFloat(process.env.CODE2PROMPT_AI_TEMPERATURE || '0.0');
  
  const anthropicModel = process.env.CODE2PROMPT_ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022';
  const openaiModel = process.env.CODE2PROMPT_OPENAI_MODEL || 'gpt-4o-mini';
  
  const anthropicApiKey = process.env.CODE2PROMPT_ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY;
  const openaiApiKey = process.env.CODE2PROMPT_OPENAI_API_KEY || process.env.OPENAI_API_KEY;

  return {
    provider,
    temperature,
    anthropicModel,
    openaiModel,
    anthropicApiKey,
    openaiApiKey,
  };
}

/**
 * Code2Prompt AI Model Service class for managing model configuration and instances
 */
export class Code2PromptAIModelService {
  private static instance: Code2PromptAIModelService;
  private modelConfig: Code2PromptModelConfig | null = null;

  private constructor() {}

  /**
   * Get singleton instance of Code2PromptAIModelService
   */
  public static getInstance(): Code2PromptAIModelService {
    if (!Code2PromptAIModelService.instance) {
      Code2PromptAIModelService.instance = new Code2PromptAIModelService();
    }
    return Code2PromptAIModelService.instance;
  }

  /**
   * Get model configuration from environment
   */
  public getModelConfig(): Code2PromptModelConfig {
    if (this.modelConfig) {
      return this.modelConfig;
    }

    this.modelConfig = loadCode2PromptModelConfig();
    return this.modelConfig;
  }

  /**
   * Validate API keys based on the configured provider
   */
  public validateApiKeys(config: Code2PromptModelConfig): void {
    if (config.provider === 'anthropic' && !config.anthropicApiKey) {
      throw new Error('ANTHROPIC_API_KEY is required when using Anthropic provider for Code2Prompt');
    }
    
    if (config.provider === 'openai' && !config.openaiApiKey) {
      throw new Error('OPENAI_API_KEY is required when using OpenAI provider for Code2Prompt');
    }
  }

  /**
   * Create model instance based on configuration
   */
  public createModelInstance(): Code2PromptModelInstance {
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
 * Convenience function to get code2prompt model service instance
 */
export function getCode2PromptModelService(): Code2PromptAIModelService {
  return Code2PromptAIModelService.getInstance();
}

