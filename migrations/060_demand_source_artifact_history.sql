-- Keep the existing demand/source key and last hash for earlier releases.
-- One source can contain several artifacts, even within a single reuse batch.
ALTER TABLE knowledge_demand_source_attempts
  ADD COLUMN other_content_hashes text[] NOT NULL DEFAULT '{}';
