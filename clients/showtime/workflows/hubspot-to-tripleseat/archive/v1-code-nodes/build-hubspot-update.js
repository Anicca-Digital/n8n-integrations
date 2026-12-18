// Node: Build HubSpot Update (Code, run once for each item)
// synced : write-back + clear the form properties + n8n_trigger = false.
// partial / failed : write the status (and first lead ID if any). Do NOT clear anything and
//                    do NOT reset n8n_trigger, so the record can be found and retried.
const cfg = $('Config').first().json.config;
const s = $json;
const wb = cfg.writeBack;
const props = {};

props[wb.status] = cfg.syncStatus[s.outcome];
if (s.firstLeadId) {
  props[wb.leadId] = s.firstLeadId; // only the first lead ID is recorded (agreed in Workshop 1)
  const now = new Date();
  props[wb.syncDate] = cfg.syncDateType === 'date' ? now.toISOString().slice(0, 10) : now.toISOString();
}
if (s.outcome === 'synced') {
  for (const k of cfg.propertiesToClear) props[k] = '';
  props[cfg.triggerProperty] = 'false';
}
return { json: { contactId: s.contactId, outcome: s.outcome, created: s.created, failed: s.failed, properties: props } };
