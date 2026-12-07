// Node: Read Events (Code, run once for all items)
// 1. Keeps only HubSpot events where n8n_trigger changed to true, one entry per contact.
// 2. Works out which HubSpot properties to read, from the Settings node, so Showtime
//    never keeps a second list.
// Output: ONE item { ids, properties } for the batch read, or nothing (the run ends).
// The webhook has no authentication. That is safe enough because Build Leads re-reads each
// contact from HubSpot and only acts when n8n_trigger is really true there.
const cfg = $('Settings').first().json;
let events = $input.first().json.body;
if (!Array.isArray(events)) events = [events];

const ids = [...new Set(events
  .filter(ev => ev && ev.propertyName === 'n8n_trigger' && String(ev.propertyValue) === 'true' && ev.objectId)
  .map(ev => String(ev.objectId)))];
if (!ids.length) return []; // e.g. n8n_trigger reset to false: nothing to do

const properties = [...new Set([
  ...Object.values(cfg.leadFieldMap),
  cfg.venuesProperty, cfg.referralProperty, cfg.notesProperty, cfg.partnerNameProperty,
  ...Object.values(cfg.customFieldMap),
  ...String(cfg.propertiesToClear).split(',').map(s => s.trim()),
  'n8n_trigger', 'tripleseat_lead_id', 'tripleseat_sync_date', 'tripleseat_sync_status',
].filter(Boolean))];
return [{ json: { ids, properties } }];
