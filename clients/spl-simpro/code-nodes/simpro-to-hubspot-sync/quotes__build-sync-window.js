// Node: Build Sync Window   ([SPL] Simpro -> HubSpot Quotes Sync)
// Sync window + config for this poller. Single source of truth: edit values HERE only.
// The watermark lives in THIS workflow's own static data, so the five sync workflows never share a window.
const CONFIG = {
  recordType: 'quote', // company | contact | site | quote | job
  label: 'Quotes',
  // --- Simpro ---
  simproBaseUrl: 'https://spl.simprosuite.com/api/v1.0',
  listPath: 'companies/4/quotes/', // changed-since list (If-Modified-Since). Quotes and Jobs use Simpro company ID 4 (confirmed with SPL).
  detailPath: 'companies/4/quotes/', // + record ID = the full record
  // --- HubSpot ---
  hubspotApiBase: 'https://api.hubapi.com',
  objectPath: 'crm/objects/2026-09/deals',
  assocObject: 'deals', // object type name used by the associations API
  idProperty: 'simpro_quote_id', // unique HubSpot property that holds the Simpro ID
  needsReadBack: true, // read the HubSpot IDs back after the write
  hubspotBatchSize: 100, // HubSpot batch limit
  deal: {
    pipeline: 'default',
    stageToBeCompleted: '3788243436', // Quote to be completed / Quote overdue
    stageWon: 'closedwon',
    stageLost: 'closedlost',
    stageDefault: '3788243437',
    cfTenderNumber: 35, // Simpro custom field IDs
    cfTenderStatus: 36,
    cfVertical: 49,
    verticalOptions: ['Residential', 'Commercial', 'Project', 'Government', 'Health'], // the options of the HubSpot property vertical; any other Simpro value is left out (see droppedValues in Finish Run). Add an option here AND in HubSpot to sync a new one. Empty list = no check.
  },
  // --- Window ---
  overlapMinutes: 2, // re-read this far back from the last window end (clock skew / late commits). Writes are idempotent.
  initialLookbackMinutes: 35, // used when there is no saved watermark (first run, or any manual run)
  windowStartOverride: '', // optional ISO date-time e.g. '2026-11-20T00:00:00Z' - forces the window start (backfill / recovery). Clear afterwards.
  debugSkipRecords: 0, // DEBUG ONLY: skip the first N changed records, so a big window can be checked slice by slice. Any value > 0 (or debugMaxRecords > 0) means the watermark is NOT saved. Set back to 0.
  debugMaxRecords: 0, // DEBUG ONLY: process at most N records (0 = all) so the run stays small enough to open and read the error.
};

const state = $getWorkflowStaticData('global'); // only persists on production (trigger) runs, not manual runs
const now = new Date();
let from;
let fromSource;

if (CONFIG.windowStartOverride) {
  from = new Date(CONFIG.windowStartOverride);
  if (isNaN(from.getTime())) {
    throw new Error('windowStartOverride is not a valid ISO date-time: ' + CONFIG.windowStartOverride);
  }
  fromSource = 'override';
} else if (state.lastWindowEnd) {
  from = new Date(new Date(state.lastWindowEnd).getTime() - CONFIG.overlapMinutes * 60000);
  fromSource = 'watermark';
} else {
  from = new Date(now.getTime() - CONFIG.initialLookbackMinutes * 60000);
  fromSource = 'initial lookback';
}
if (from.getTime() >= now.getTime()) {
  throw new Error('Sync window starts in the future (' + from.toISOString() + '). Check windowStartOverride and the saved watermark.');
}

return [{ json: {
  ...CONFIG,
  listUrl: CONFIG.simproBaseUrl + '/' + CONFIG.listPath,
  detailUrlPrefix: CONFIG.simproBaseUrl + '/' + CONFIG.detailPath,
  objectUrl: CONFIG.hubspotApiBase + '/' + CONFIG.objectPath,
  windowFrom: from.toISOString(),
  windowTo: now.toISOString(),
  ifModifiedSince: from.toUTCString(), // Simpro If-Modified-Since needs an HTTP-date in GMT
  fromSource,
} }];
