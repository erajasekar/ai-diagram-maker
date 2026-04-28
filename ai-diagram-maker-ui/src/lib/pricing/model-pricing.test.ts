import { describe, expect, it } from 'vitest';
import { calculateAICredits, getModelPricing } from './model-pricing';

describe('model-pricing', () => {
  it('resolves Sonnet 4.6 pricing directly', () => {
    const pricing = getModelPricing('claude-sonnet-4.6');
    expect(pricing).not.toBeNull();
    expect(pricing?.baseInputTokens).toBe(3);
    expect(pricing?.outputTokens).toBe(15);
  });

  it('resolves pricing for provider-prefixed model names', () => {
    const pricing = getModelPricing('anthropic:claude-sonnet-4.6');
    expect(pricing).not.toBeNull();
    expect(pricing?.baseInputTokens).toBe(3);
  });

  it('keeps Sonnet 4.6 credit math unchanged for known usage', () => {
    const result = calculateAICredits('claude-sonnet-4.6', 1000, 2000, 8000, 0);
    expect(result.costUsd).toBeCloseTo(0.0354, 6);
    expect(result.baseCostPerCredit).toBeCloseTo(0.003, 6);
    expect(result.credits).toBe(12);
  });
});
