-- Create installation_states table for CSRF protection
CREATE TABLE IF NOT EXISTS installation_states (
  state TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  workspace_id TEXT,
  return_url TEXT,
  created_at TIMESTAMP(6) WITH TIME ZONE NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP(6) WITH TIME ZONE NOT NULL
);

-- Index for cleanup operations
CREATE INDEX IF NOT EXISTS installation_states_expires_at_idx ON installation_states(expires_at);

-- Index for user lookup
CREATE INDEX IF NOT EXISTS installation_states_user_id_idx ON installation_states(user_id);

