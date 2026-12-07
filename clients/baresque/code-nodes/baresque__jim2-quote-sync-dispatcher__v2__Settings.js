// BAR001:Baresque | TRIGGER | Sync Jim2 Quotes to HubSpot (v2) | node: Settings
// Source of truth is the workflow JSON; keep this copy in step.
// All environment-specific values live here. Everything downstream reads them from this node.
const cfg = {
  accountManagerId: null,                // null = ALL account managers (no filter). Put a Jim2 card id here to limit to one person.
  accountManagerInitials: '',            // blank = n8n does not set the deal's jim2_account_manager. Workers then read the BD name from the quote comments.
  modifiedSince: '2026-05-01T00:00:00',  // fixed start: only Jim2 quotes changed after this. Set to null to use lookbackDays instead.
  lookbackDays: 3,                       // used only when modifiedSince is null: a rolling window, enough for a nightly run with overlap
  dealPipelineId: '805555820',           // HubSpot Sales Pipeline (portal 21306972)
  dealStageId: '1185288085',             // fallback stage for a new deal when the Jim2 status is not in stageMap (Prospect)
  updateStatusProperty: true,            // copy the Jim2 status into the deal text property jim2_quote_status when it changes
  stageWriteMode: 'log',                 // 'log' = only record the planned stage moves in the run log. 'write' = move the deals. Start on 'log', review, then switch.
  // Jim2 quote status (lower case, letters and digits only) -> HubSpot stage id. Confirmed 7 Dec 2026.
  stageMap: {
    prospect: '1185288085',              // Prospect
    booked: '1185288086',                // Booked
    fishing: '1185288086',               // Fishing has no HubSpot stage (removed 29 Oct): mapped to Booked
    sent: '1185288088',                  // Sent
    estimate: '1333718182',              // Estimate
    estcomp: '1333718183',               // Est. Comp.
    accepted: '1333718184',              // ACCEPTED
    rejected: '1185288090',              // Closed Lost
    cancel: '1185288090'                 // Closed Lost
  },
  // Quotes in these Jim2 statuses are finished: they update an existing deal but never create a new one.
  finishedStatuses: ['accepted', 'rejected', 'cancel'],
  // n8n never moves a deal out of these stages. Closed Won and Finished are set by the HubSpot workflow when the job is linked. Closed Lost is set by sales or by n8n.
  terminalStageIds: ['1185288089', '1505244321', '1185288090']
};
cfg.since = cfg.modifiedSince || new Date(Date.now() - cfg.lookbackDays * 86400000).toISOString().slice(0, 19);
return [{ json: cfg }];
