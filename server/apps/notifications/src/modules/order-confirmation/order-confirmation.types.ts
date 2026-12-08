/** sent: delivered now; already-sent: an earlier attempt delivered it; skipped: order gone or unpaid. */
export type ConfirmationResult = 'sent' | 'already-sent' | 'skipped';
