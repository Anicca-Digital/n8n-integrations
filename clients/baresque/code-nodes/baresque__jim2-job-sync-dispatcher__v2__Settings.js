// BAR001:Baresque | TRIGGER | Sync Jim2 Jobs to HubSpot (v2) | node: Settings
// Source of truth is the workflow JSON; keep this copy in step.
// All environment-specific values live here. Everything downstream reads them from this node.
return [{ json: {
  accountManagerId: null,                // null = ALL account managers (no filter). Put a Jim2 card id here to limit to one person.
  accountManagerInitials: '',            // blank = n8n does not set the deal's jim2_account_manager
  dealPipelineId: '805555820',           // HubSpot Sales Pipeline (portal 21306972)
  dealStageId: '1185288085'              // stage for a quote deal the job sync has to create (Prospect)
} }];
