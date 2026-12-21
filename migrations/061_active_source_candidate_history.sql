BEGIN;

-- Active source counters include every candidate status for each extraction
-- task. The partial indexes omit rejected and other historical candidates.
CREATE INDEX knowledge_candidates_task_history_idx
  ON knowledge_candidates (pipeline_task_id);

COMMIT;
