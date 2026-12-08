// Node: Summarise Results (Code, run once for all items)
// Joins each Tripleseat response to its lead, groups by contact and prepares ONE batch
// update for HubSpot.
//   synced : write-back + clear the form properties + n8n_trigger = false
//   partial / failed : write the status (and first lead ID) only. Nothing is cleared, so the
//                      record can be found and retried.
const cfg = $('Settings').first().json;
const sent = $('Build Leads').all();
const groups = new Map();

$input.all().forEach((it, i) => {
  const r = it.json, m = sent[i].json;
  let body = r.body ?? r.data; // the response text can arrive as body or data
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { /* keep text */ } }
  const leadId = body && (body.lead_id ?? body.id ?? (body.lead && body.lead.id) ?? (body.results && body.results.id));
  // The docs promise a success message on success and an "errors" collection on failure; no lead ID field is documented.
  // Tripleseat answers HTTP 200 even for rejected leads, so look for a non-empty "errors" collection.
  const errs = body && body.errors;
  const hasErrors = Array.isArray(errs) ? errs.length > 0 : !!errs && Object.keys(errs).length > 0;
  const ok = !r.error && r.statusCode >= 200 && r.statusCode < 300 && body !== undefined && body !== '' && !hasErrors;
  const error = ok ? '' : String(r.error
    ? (typeof r.error === 'string' ? r.error : (r.error.message || JSON.stringify(r.error)))
    : hasErrors ? `Tripleseat rejected the lead: ${(Array.isArray(errs) ? errs : Object.entries(errs).map(([k, v]) => `${k} ${v}`)).join('; ')}`
    : `HTTP ${r.statusCode}: ${typeof body === 'string' ? body : JSON.stringify(body)}`).slice(0, 400);
  if (!groups.has(m.contactId)) groups.set(m.contactId, { contactId: m.contactId, who: m.who, created: [], failed: [] });
  const g = groups.get(m.contactId);
  if (ok) g.created.push({ venue: m.venue, leadId: leadId ? String(leadId) : '' });
  else g.failed.push({ venue: m.venue, error });
});

const inputs = [], report = [];
for (const g of groups.values()) {
  g.outcome = !g.failed.length ? 'synced' : g.created.length ? 'partial' : 'failed';
  const props = { tripleseat_sync_status: cfg.syncStatusValues[g.outcome] };
  if (g.created.length) { // only the first lead ID is recorded (agreed with Showtime)
    if (g.created[0].leadId) props.tripleseat_lead_id = g.created[0].leadId; // blank if the response carries no ID
    props.tripleseat_sync_date = new Date().toISOString();
  }
  if (g.outcome === 'synced') {
    for (const k of String(cfg.propertiesToClear).split(',').map(s => s.trim()).filter(Boolean)) props[k] = '';
    props.n8n_trigger = 'false';
  }
  inputs.push({ id: g.contactId, properties: props });
  report.push(g);
}
return [{ json: { inputs, report } }];
