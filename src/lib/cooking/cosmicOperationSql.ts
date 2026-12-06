/**
 * The statements the cosmic-operation reconciler and its diagnostics run.
 *
 * @file src/lib/cooking/cosmicOperationSql.ts
 */

const OPEN_STATUSES = "('claimed', 'debited', 'generating', 'refund_pending')";
const COLUMNS =
  "operation_key, user_id, status, request_fingerprint, recipe_id, debit_tx_id, refund_tx_id, error_message, created_at, updated_at, expires_at";
/** What a sweep takes: open and past its lease; without a debit, also quiet for 5 minutes. */
export const SWEEPABLE = `status IN ${OPEN_STATUSES} AND expires_at < NOW() AND (debit_tx_id IS NOT NULL OR updated_at < NOW() - INTERVAL '5 minutes')`;
/** What an operator should see: past its lease, or holding a refund not yet made. */
const STRANDED = `((status IN ${OPEN_STATUSES} AND expires_at < NOW()) OR status = 'refund_pending')`;
export const TOTALS_SELECT = [
  `SELECT agg.total, agg.active_locks, agg.expired_stranded, agg.completed, agg.refunded, agg.failed,`,
  `spr.last_run_at, spr.last_run_status, spr.last_run_payload`,
  `FROM (SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status IN ${OPEN_STATUSES} AND status <> 'refund_pending' AND expires_at >= NOW())::int AS active_locks,`,
  `COUNT(*) FILTER (WHERE ${STRANDED})::int AS expired_stranded,`,
  `COUNT(*) FILTER (WHERE status = 'completed')::int AS completed, COUNT(*) FILTER (WHERE status = 'refunded')::int AS refunded,`,
  `COUNT(*) FILTER (WHERE status = 'failed')::int AS failed FROM cosmic_generation_operations) agg`,
  `LEFT JOIN LATERAL (SELECT started_at AS last_run_at, status AS last_run_status, response_payload AS last_run_payload FROM synthetic_probe_results WHERE probe_name = 'cron:reconcile-cosmic-operations' ORDER BY started_at DESC LIMIT 1) spr ON true`,
].join(" ");
export const STRANDED_SELECT = `SELECT ${COLUMNS} FROM cosmic_generation_operations WHERE ${STRANDED} ORDER BY expires_at ASC LIMIT $1`;
export const PREVIEW_SELECT = `SELECT ${COLUMNS} FROM cosmic_generation_operations WHERE ${SWEEPABLE} ORDER BY expires_at ASC LIMIT $1`;
