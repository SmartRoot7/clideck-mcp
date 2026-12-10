-- Retry only the latest approved answer blocked by the legacy risk name.
-- Keep exhausted tasks and their evidence intact for audit.
WITH retry AS (
  INSERT INTO pipeline_tasks (
    task_type, stage, priority, dedupe_key, payload, knowledge_demand_id, queue_class
  )
  SELECT failed.task_type, failed.stage, failed.priority, failed.dedupe_key,
         failed.payload, failed.knowledge_demand_id, failed.queue_class
  FROM pipeline_tasks failed
  JOIN technical_demand_answers answer ON answer.publication_task_id = failed.id
  JOIN pipeline_tasks review ON review.id = answer.review_task_id AND review.status = 'completed'
  JOIN knowledge_demands demand ON demand.id = answer.demand_id
  WHERE failed.task_type = 'technical_answer_publication'
    AND failed.status = 'failed'
    AND failed.failure_code = 'PIPELINE_MECHANICAL_FAILURE'
    AND failed.failure_message LIKE '%violates check constraint "knowledge_revisions_risk_level_check"%'
    AND failed.payload #> '{proposed_answer,approved}' = 'true'::jsonb
    AND failed.payload #>> '{proposed_answer,candidate,risk_level}' = 'changes_state'
    AND failed.payload ->> 'answer_id' = answer.id::text
    AND answer.status = 'publication_queued'
    AND answer.revision_id IS NULL
    AND answer.feedback_hash = demand.context ->> 'technical_feedback_hash'
    AND demand.status = 'failed'
    AND demand.last_error_code = 'PIPELINE_MECHANICAL_FAILURE'
    AND NOT EXISTS (
      SELECT 1 FROM technical_demand_answers newer
      WHERE newer.demand_id = answer.demand_id
        AND (newer.created_at, newer.id) > (answer.created_at, answer.id)
    )
  ON CONFLICT (dedupe_key) WHERE status IN ('queued', 'claimed', 'running') DO NOTHING
  RETURNING id, payload
)
UPDATE technical_demand_answers answer
SET publication_task_id = retry.id, updated_at = now()
FROM retry
WHERE answer.id = (retry.payload ->> 'answer_id')::uuid;
