/**
 * Env fields needed for the diagram LLM picker (kept separate to avoid circular imports with config.ts).
 */
export interface DiagramLlmEnvSlice {
  /**
   * @deprecated Legacy fallback only. Default selection now comes from AVAILABLE_MODELS order.
   */
  AI_PROVIDER?: 'anthropic' | 'openai';
  AVAILABLE_MODELS?: string;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL: string;
  ANTHROPIC_MODEL_ALT?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL: string;
  OPENAI_MODEL_ALT?: string;
}

export type DiagramLlmProvider = 'anthropic' | 'openai';

export interface DiagramLlmChoice {
  provider: DiagramLlmProvider;
  modelId: string;
}

export interface DiagramLlmOption {
  id: string;
  provider: DiagramLlmProvider;
  modelId: string;
  label: string;
}

/** localStorage key for persisting the user's last diagram LLM selection */
export const DIAGRAM_LLM_CHOICE_STORAGE_KEY = 'adm_diagram_llm_choice_v1';
/** Legacy key kept for backward compatibility and manual DevTools checks. */
export const LEGACY_CHAT_SELECTED_MODEL_STORAGE_KEY = 'chat_selected_model';

function parseAvailableModels(value: string | undefined): string[] {
  if (!value) return [];
  const normalized = value.trim();
  const unwrapped =
    normalized.startsWith('[') && normalized.endsWith(']')
      ? normalized.slice(1, -1)
      : normalized;
  return Array.from(
    new Set(
      unwrapped
        .split(',')
        .map((v) => v.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    )
  );
}

function inferProviderFromModelId(modelId: string): DiagramLlmProvider | null {
  const normalized = modelId.toLowerCase().trim();
  if (normalized.startsWith('claude-')) return 'anthropic';
  if (normalized.startsWith('gpt-')) return 'openai';
  return null;
}

function labelForModelId(modelId: string, provider: DiagramLlmProvider): string {
  const m = modelId.toLowerCase();
  if (m.includes('claude-sonnet') && (m.includes('4-6') || m.includes('4.6'))) {
    return 'Claude Sonnet 4.6';
  }
  if (m.includes('claude-haiku') && (m.includes('4-5') || m.includes('4.5'))) {
    return 'Claude Haiku 4.5';
  }
  if (m.includes('claude-haiku')) return 'Claude Haiku';
  if (m === 'gpt-5.1' || m.includes('gpt-5.1')) return 'GPT 5.1';
  if (m.includes('gpt-5-mini')) return 'GPT 5 mini';
  if (m.includes('sonnet')) return 'Claude Sonnet';
  if (provider === 'anthropic') return `Claude (${modelId})`;
  return modelId;
}

/**
 * Build selectable diagram/chat LLM options from env.
 * Only includes providers that have an API key set.
 */
export function buildDiagramLlmOptionsFromEnv(cfg: DiagramLlmEnvSlice): DiagramLlmOption[] {
  const out: DiagramLlmOption[] = [];
  const seen = new Set<string>();

  const push = (provider: DiagramLlmProvider, modelId: string) => {
    const trimmed = modelId.trim();
    if (!trimmed) return;
    const id = `${provider}:${trimmed}`;
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      provider,
      modelId: trimmed,
      label: labelForModelId(trimmed, provider),
    });
  };

  const availableModels = parseAvailableModels(cfg.AVAILABLE_MODELS);
  if (availableModels.length > 0) {
    for (const modelId of availableModels) {
      const provider = inferProviderFromModelId(modelId);
      if (!provider) {
        console.warn(
          `[llm-model-options] Ignoring model "${modelId}" because provider could not be inferred. Supported prefixes: claude-, gpt-.`
        );
        continue;
      }
      if (provider === 'anthropic' && !cfg.ANTHROPIC_API_KEY) continue;
      if (provider === 'openai' && !cfg.OPENAI_API_KEY) continue;
      push(provider, modelId);
    }
  } else {
    // Legacy fallback: provider-specific env vars
    if (cfg.ANTHROPIC_API_KEY) {
      push('anthropic', cfg.ANTHROPIC_MODEL);
      if (cfg.ANTHROPIC_MODEL_ALT?.trim()) {
        push('anthropic', cfg.ANTHROPIC_MODEL_ALT);
      }
    }
    if (cfg.OPENAI_API_KEY) {
      push('openai', cfg.OPENAI_MODEL);
      if (cfg.OPENAI_MODEL_ALT?.trim()) {
        push('openai', cfg.OPENAI_MODEL_ALT);
      }
    }
  }

  if (out.length > 0) return out;

  // Last-resort fallback when AVAILABLE_MODELS is empty/misconfigured.
  if (cfg.ANTHROPIC_API_KEY && cfg.ANTHROPIC_MODEL?.trim()) {
    push('anthropic', cfg.ANTHROPIC_MODEL);
  }
  if (cfg.OPENAI_API_KEY && cfg.OPENAI_MODEL?.trim()) {
    push('openai', cfg.OPENAI_MODEL);
  }
  return out;
}

export function getDefaultDiagramLlmChoice(cfg: DiagramLlmEnvSlice): DiagramLlmChoice {
  const options = buildDiagramLlmOptionsFromEnv(cfg);
  const first = options[0];
  if (first) {
    return { provider: first.provider, modelId: first.modelId };
  }

  // Ultra-safe fallback if options cannot be built at all.
  const fallbackProvider: DiagramLlmProvider =
    cfg.AI_PROVIDER === 'openai' ? 'openai' : 'anthropic';
  const fallbackModel =
    fallbackProvider === 'openai' ? cfg.OPENAI_MODEL : cfg.ANTHROPIC_MODEL;
  return { provider: fallbackProvider, modelId: fallbackModel };
}

export function isDiagramLlmChoiceAllowed(
  choice: DiagramLlmChoice,
  options: DiagramLlmOption[]
): boolean {
  return options.some(
    (o) => o.provider === choice.provider && o.modelId === choice.modelId
  );
}

/** Validate shape of a client-supplied `llmChoice` object (not the full POST body). */
export function normalizeDiagramLlmChoiceInput(input: unknown): DiagramLlmChoice | null {
  if (!input || typeof input !== 'object') return null;
  const c = input as Record<string, unknown>;
  const provider = c.provider;
  const modelId = c.modelId;
  if (provider !== 'anthropic' && provider !== 'openai') return null;
  if (typeof modelId !== 'string' || !modelId.trim()) return null;
  return { provider, modelId: modelId.trim() };
}

export function resolveDiagramLlmChoice(
  cfg: DiagramLlmEnvSlice,
  fromClient: DiagramLlmChoice | null
): DiagramLlmChoice {
  const options = buildDiagramLlmOptionsFromEnv(cfg);
  if (fromClient && isDiagramLlmChoiceAllowed(fromClient, options)) {
    return fromClient;
  }
  return getDefaultDiagramLlmChoice(cfg);
}
