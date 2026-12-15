-- Recheck a demand after a source on its own target finishes. Avoid scanning
-- the complete source catalog for every exhausted question during refill.
CREATE INDEX source_candidates_terminal_target_updated_idx
  ON source_candidates (coverage_target_id, updated_at DESC)
  WHERE status IN ('completed', 'completed_with_exceptions');
