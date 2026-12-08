// Settings for WF08. Edit here only.
return [{ json: {
  pipelineId: '805555820',
  // Deals in these stages are never written back: Closed Won, Finished, Closed Lost
  excludedStageIds: ['1185288089', '1505244321', '1185288090'],
  // Deals edited in HubSpot in the last N hours are checked. The run is safe to repeat: equal dates are skipped.
  lookbackHours: 26,
  // HubSpot stores the close date as a point in time. This zone decides which calendar day it is.
  portalTimeZone: 'Australia/Sydney',
  maxDeals: 100,
  sinceMs: String(Date.now() - 26 * 3600 * 1000)
} }];