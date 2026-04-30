import { describe, expect, it } from 'vitest';

import { calculateAICredits, getModelPricing } from './model-pricing';

describe('getModelPricing', () => {
  it('matches Anthropic provider-prefixed Sonnet model IDs', () => {
    const pricing = getModelPricing('anthropic:claude-sonnet-4-5-20250929');
    expect(pricing).not.toBeNull();
    expect(pricing?.baseInputTokens).toBe(3);
    expect(pricing?.outputTokens).toBe(15);
  });

  it('matches Anthropic provider-prefixed Sonnet 4.6 model IDs', () => {
    const pricing = getModelPricing('anthropic:claude-sonnet-4-6-20250929');
    expect(pricing).not.toBeNull();
    expect(pricing?.baseInputTokens).toBe(3);
    expect(pricing?.outputTokens).toBe(15);
  });

  it('matches Anthropic provider-prefixed Haiku model IDs', () => {
    const pricing = getModelPricing('anthropic:claude-haiku-4-5-20251001');
    expect(pricing).not.toBeNull();
    expect(pricing?.baseInputTokens).toBe(1);
    expect(pricing?.outputTokens).toBe(5);
  });

  it('matches OpenAI GPT model IDs', () => {
    const pricing = getModelPricing('openai:gpt-5.1');
    expect(pricing).not.toBeNull();
    expect(pricing?.baseInputTokens).toBe(1.25);
    expect(pricing?.outputTokens).toBe(10);
  });
});

describe('calculateAICredits', () => {
  it('calculates credits using configured pricing for gpt-5.1', () => {
    const result = calculateAICredits('openai:gpt-5.1', 1000, 1500, 0, 0);

    expect(result.credits).toBe(13);
    expect(result.costUsd).toBe(0.01625);
    expect(result.baseCostPerCredit).toBe(0.00125);
  });

  it('keeps charging non-zero credits for unknown models', () => {
    const result = calculateAICredits('openai:gpt-unknown-model', 1000, 1500, 0, 0);

    expect(result.credits).toBe(0);
    expect(result.costUsd).toBe(0);
    expect(result.baseCostPerCredit).toBe(0.003);
  });
});
