// Node: Finish Run   (all five sync workflows)
// Runs ONCE per poll: when everything is done, or straight away when there was nothing to sync.
// Fails the run (-> error workflow) if any record failed; only advances the watermark on full success.
const cfg = $('Build Sync Window').first().json;
const get = (name) => { try { return $(name).first().json; } catch (e) { return null; } }; // null when that branch did not run

const changed = $('Build Record List').all().filter(i => i.json.hasRecords === true).length;
const sel = get('Collect Records');
const upsert = get('Check Upsert Results');
const assoc = get('Check Association Results');
const li = get('Check Line Item Results');

const getAll = (name) => { try { return $(name).all(); } catch (e) { return []; } }; // [] when that node is not in this workflow / did not run
const droppedValues = getAll('Build Upsert Batches').flatMap(i => (i.json.meta && i.json.meta.dropped) || []);

const failures = [...((sel && sel.failures) || []), ...((li && li.failures) || [])];
if (failures.length > 0) {
  const lines = failures.slice(0, 20).map(f => '- ' + f.type + ' ' + f.id + ': ' + f.error);
  throw new Error(failures.length + ' ' + cfg.label + ' record(s) failed for window ' + cfg.windowFrom + ' to ' + cfg.windowTo
    + '. The window is NOT advanced, so the next run re-reads it (writes are idempotent).\n' + lines.join('\n'));
}

// Full success: advance the watermark. Only persists on production (trigger) runs.
const debugLimited = (Number(cfg.debugSkipRecords) || 0) > 0 || (Number(cfg.debugMaxRecords) || 0) > 0; // a debug slice must never move the window
if (!debugLimited) {
  const state = $getWorkflowStaticData('global');
  state.lastWindowEnd = cfg.windowTo;
}

return [{ json: {
  status: 'ok',
  recordType: cfg.recordType,
  changedInSimpro: changed,
  syncedRecords: sel ? sel.records.length : 0,
  skippedGone: sel ? sel.skippedGone.length : 0,
  skippedDuplicates: sel ? (sel.skippedDuplicates ?? []).length : 0,
  sharedEmailContacts: sel ? (sel.sharedEmails ?? []).length : 0,
  sharedEmailDetails: sel ? (sel.sharedEmails ?? []).slice(0, 25).map(d => 'Simpro ' + d.id + ' (' + d.email + '): ' + d.reason) : [],
  droppedValues: droppedValues.length,
  droppedValueDetails: droppedValues.slice(0, 25).map(d => 'Simpro ' + d.id + ' ' + d.property + ': "' + d.value + '" is not an allowed HubSpot option, left out'),
  emailLookupFailures: sel ? (sel.lookupFailures ?? 0) : 0,
  invalidEmailsIgnored: sel ? (sel.invalidEmails ?? []).length : 0,
  invalidEmailDetails: sel ? (sel.invalidEmails ?? []).slice(0, 25).map(d => 'Simpro ' + d.id + ': "' + d.email + '"') : [],
  skippedInvalid: sel ? (sel.skippedInvalid ?? []).length : 0,
  invalidDetails: sel ? (sel.skippedInvalid ?? []).slice(0, 25).map(d => 'Simpro ' + d.id + ': ' + d.reason) : [],
  duplicateDetails: sel ? (sel.skippedDuplicates ?? []).slice(0, 25).map(d => 'Simpro ' + d.id + ' (' + d.email + '): ' + d.reason) : [],
  writtenToHubSpot: upsert ? (upsert.written ?? 0) : 0,
  associations: assoc ? assoc.associations : null,
  lineItems: li ? li.lineItems : null,
  windowFrom: cfg.windowFrom,
  windowTo: cfg.windowTo,
  windowStartedFrom: cfg.fromSource,
  watermarkSavedTo: debugLimited ? 'NOT saved (debug slice: debugSkipRecords / debugMaxRecords is set)' : cfg.windowTo,
} }];
