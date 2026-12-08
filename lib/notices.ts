/** The notice kinds the backend issues, in the order a repo meets them. */
export const NOTICE_KINDS = [
  "agreement_proposed",
  "repo_proposed",
  "margin_call",
  "margin_call_met",
  "margin_call_overdue",
  "repurchase_date_approaching",
  "repurchase_overdue",
  "termination_demanded",
  "substitution_requested",
  "default_closed_out",
] as const;

/** "margin_call_met" -> "margin call met". */
export const kindLabel = (kind: string) => kind.replaceAll("_", " ");
