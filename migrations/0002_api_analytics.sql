CREATE TABLE IF NOT EXISTS api_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  status INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS api_requests_created_at_idx ON api_requests(created_at);
CREATE INDEX IF NOT EXISTS api_requests_session_id_idx ON api_requests(session_id);
