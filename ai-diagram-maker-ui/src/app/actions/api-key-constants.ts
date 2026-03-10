/**
 * Error messages for API key server actions.
 * Shared with UI (e.g. useApiKeys) for consistent copy.
 */
export const API_KEY_ACTION_ERRORS = {
  load: 'Failed to load API keys',
  create: 'Failed to create API key',
  nameRequired: 'Name is required',
  delete: 'Failed to delete API key',
  deactivate: 'Failed to deactivate API key',
  activate: 'Failed to activate API key',
} as const

/** Path revalidated after API key mutations */
export const API_KEY_SETTINGS_PATH = '/settings'
