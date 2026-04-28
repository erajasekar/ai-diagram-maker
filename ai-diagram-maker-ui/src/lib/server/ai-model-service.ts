/**
 * AI Model Service
 * 
 * Handles AI model configuration, validation, and instance creation.
 * Supports both Anthropic and OpenAI providers with proper error handling.
 */

import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { config } from "@/lib/config";
import { parseChatModelOptions, type ChatModelOption } from "@/lib/chat-model-options";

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
  selectedModel: {
    id: string;
    provider: AIProvider;
    model: string;
    label: string;
  };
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

  public getChatModelOptions(): ChatModelOption[] {
    const aiConfig = config.ai;
    const configuredOptions = parseChatModelOptions(process.env.CHAT_MODEL_OPTIONS_JSON);
    const fallbackModel = aiConfig.provider === 'openai' ? aiConfig.openai.model : aiConfig.anthropic.model;
    const fallback: ChatModelOption = {
      id: fallbackModel,
      provider: aiConfig.provider,
      model: fallbackModel,
      label: fallbackModel,
      enabled: true,
    };

    const filtered = configuredOptions.filter((option) => option.enabled !== false);
    return filtered.length > 0 ? filtered : [fallback];
  }

  private resolveSelectedModel(selectedModelId?: string): ChatModelOption {
    const options = this.getChatModelOptions();
    if (!selectedModelId) return options[0];
    const match = options.find((option) => option.id.toLowerCase() === selectedModelId.toLowerCase());
    if (!match) {
      throw new Error(`Unsupported chat model: ${selectedModelId}`);
    }
    return match;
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
  public createModelInstance(selectedModelId?: string): ModelInstance {
    const config = this.getModelConfig();
    const selectedModel = this.resolveSelectedModel(selectedModelId);
    const effectiveConfig: ModelConfig = {
      ...config,
      provider: selectedModel.provider,
      anthropicModel: selectedModel.provider === 'anthropic' ? selectedModel.model : config.anthropicModel,
      openaiModel: selectedModel.provider === 'openai' ? selectedModel.model : config.openaiModel,
    };
    this.validateApiKeys(effectiveConfig);

    const model = selectedModel.provider === 'openai'
      ? openai(selectedModel.model)
      : anthropic(selectedModel.model);

    return { model, config: effectiveConfig, selectedModel };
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
