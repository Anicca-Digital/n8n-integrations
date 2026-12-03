// BAR001:Baresque | TRIGGER | Sync Jim2 Quotes to HubSpot (v2) | node: Settings
// Source of truth is the workflow JSON; keep this copy in step.
// All environment-specific values live here. Everything downstream reads them from this node.
return [{ json: {
  accountManagerId: 25028,               // Jim2 account manager id. Same filter as the live sync (one person). Change or remove for migration.
  accountManagerInitials: 'CHEV.JACK',   // written to the deal's jim2_account_manager. Same as the live sync.
  modifiedSince: '2026-05-01T00:00:00',  // only Jim2 records changed after this. Same as the live sync. Move back for migration.
  dealPipelineId: '805555820',           // HubSpot Sales Pipeline (confirmed 3 Dec, portal 21306972)
  dealStageId: '1185288085',             // Prospect (HubSpot stage list, 3 Dec). Same stage the live sync uses for new quote deals. 1185288086 is Booked.
  updateStatusProperty: true             // quote dispatcher only: copy the Jim2 status into the deal's jim2_quote_status text property when it changes
} }];
