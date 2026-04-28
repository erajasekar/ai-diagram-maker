export type ChatModelProvider = 'anthropic' | 'openai';

export interface ChatModelOption {
  id: string;
  provider: ChatModelProvider;
  model: string;
  label: string;
  enabled?: boolean;
}

export const DEFAULT_CHAT_MODEL_OPTIONS: ChatModelOption[] = [
  { id: 'claude-sonnet-4.6', provider: 'anthropic', model: 'claude-sonnet-4.6', label: 'Claude Sonnet 4.6', enabled: true },
  { id: 'claude-haiku-4.5', provider: 'anthropic', model: 'claude-haiku-4.5', label: 'Claude Haiku 4.5', enabled: true },
  { id: 'gpt-5.1-mini', provider: 'openai', model: 'gpt-5.1-mini', label: 'GPT 5.1 Mini', enabled: true },
  { id: 'gpt-5.1', provider: 'openai', model: 'gpt-5.1', label: 'GPT 5.1', enabled: true },
];

export function parseChatModelOptions(raw: string | undefined): ChatModelOption[] {
  if (!raw?.trim()) return DEFAULT_CHAT_MODEL_OPTIONS;

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return DEFAULT_CHAT_MODEL_OPTIONS;

    const options = parsed
      .filter((item): item is ChatModelOption =>
        Boolean(
          item &&
          typeof item === 'object' &&
          typeof (item as ChatModelOption).id === 'string' &&
          ((item as ChatModelOption).provider === 'anthropic' || (item as ChatModelOption).provider === 'openai') &&
          typeof (item as ChatModelOption).model === 'string' &&
          typeof (item as ChatModelOption).label === 'string'
        )
      )
      .map((item) => ({ ...item, enabled: item.enabled !== false }))
      .filter((item) => item.enabled !== false);

    return options.length > 0 ? options : DEFAULT_CHAT_MODEL_OPTIONS;
  } catch {
    return DEFAULT_CHAT_MODEL_OPTIONS;
  }
}

export function getClientChatModelOptions(): ChatModelOption[] {
  return parseChatModelOptions(process.env.NEXT_PUBLIC_CHAT_MODEL_OPTIONS_JSON);
}
