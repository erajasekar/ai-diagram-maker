/** Number of skeleton rows shown while API keys are loading */
export const API_KEYS_LOADING_SKELETON_COUNT = 3

/** Copy feedback duration in ms */
export const API_KEY_COPY_FEEDBACK_MS = 2000

export const API_KEYS_COPY = {
  sectionTitle: 'API Keys',
  createButton: 'Create API key',
  createDialogTitle: 'Create API key',
  createDialogDescription:
    'Give this key a name so you can recognize it later (e.g. "MCP Server", "CLI").',
  namePlaceholder: 'e.g. MCP Server',
  nameLabel: 'Name',
  cancel: 'Cancel',
  creating: 'Creating…',
  create: 'Create',

  newKeyDialogTitle: 'API key created',
  newKeyDialogDescription: "Copy your key now. It won't be shown again.",
  copyKeyTitle: 'Copy key',
  copied: 'Copied',
  copy: 'Copy',
  done: 'Done',
  newKeySecurityWarning:
    'Store this key securely. Anyone with this key can access your account. Do not share it or commit it to version control.',

  loadErrorTitle: 'Failed to load API keys',
  tryAgain: 'Try again',
  emptyTitle: 'No API keys yet',
  emptyDescription: 'Create an API key to use with the MCP server or CLI.',

  deactivateTitle: 'Deactivate API key',
  deactivateButtonTitle: 'Deactivate API key',
  deactivateSr: 'Deactivate',

  deleteTitle: 'Delete API key',
  deleteButtonTitle: 'Delete API key',
  deleteSr: 'Delete',

  deleteDialogTitle: 'Delete API key',
  deleteDialogDescription: (name: string) =>
    `Permanently delete the API key "${name}"? This cannot be undone. Any applications using this key will stop working.`,
  deleteConfirmText: 'Delete',

  revokeDialogTitle: 'Deactivate API key',
  revokeDialogDescription: (name: string) =>
    `Deactivate the API key "${name}"? It will no longer work for authentication. You can still delete it later.`,
  revokeConfirmText: 'Deactivate',

  activateButtonTitle: 'Activate API key',
  activateSr: 'Activate',
  activateDialogTitle: 'Activate API key',
  activateDialogDescription: (name: string) =>
    `Activate the API key "${name}"? It will work for authentication again.`,
  activateConfirmText: 'Activate',

  cancelText: 'Cancel',
} as const
