// Node: Summarise Results (Code, run once for all items)
// Joins each Tripleseat response to its contact and prepares ONE batch update for HubSpot.
//   synced : lead ID + date + status, clear the form properties, n8n_trigger = false
//   failed : status only. Nothing is cleared, so the record can be found and retried.
const cfg = $('Settings').first().json;
const sent = $('Build Leads').all();
const inputs = [], report = [];

$input.all().forEach((it, i) => {
  const r = it.json, m = sent[i].json;
  let body = r.body ?? r.data; // the response text can arrive as body or data
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { /* keep text */ } }
  const leadId = body && (body.lead_id ?? body.id ?? (body.lead && body.lead.id) ?? (body.results && body.results.id));
  // Tripleseat answers HTTP 200 even for rejected leads, so look for a non-empty "errors" collection.
  // No lead ID field is documented; a missing ID does not make the lead a failure.
  const errs = body && body.errors;
  const hasErrors = Array.isArray(errs) ? errs.length > 0 : !!errs && Object.keys(errs).length > 0;
  const ok = !r.error && r.statusCode >= 200 && r.statusCode < 300 && body !== undefined && body !== '' && !hasErrors;
  const error = ok ? '' : String(r.error
    ? (typeof r.error === 'string' ? r.error : (r.error.message || JSON.stringify(r.error)))
    : hasErrors ? `Tripleseat rejected the lead: ${(Array.isArray(errs) ? errs : Object.entries(errs).map(([k, v]) => `${k} ${v}`)).join('; ')}`
    : `HTTP ${r.statusCode}: ${typeof body === 'string' ? body : JSON.stringify(body)}`).slice(0, 400);

  const props = { tripleseat_sync_status: cfg.syncStatusValues[ok ? 'synced' : 'failed'] };
  if (ok) {
    if (leadId) props.tripleseat_lead_id = String(leadId); // left alone if the response carries no ID
    props.tripleseat_sync_date = new Date().toISOString();
    for (const k of String(cfg.propertiesToClear).split(',').map(s => s.trim()).filter(Boolean)) props[k] = '';
    props.n8n_trigger = 'false';
  }
  inputs.push({ id: m.contactId, properties: props });
  report.push({ contactId: m.contactId, who: m.who, venues: m.venues, ok, leadId: ok && leadId ? String(leadId) : '', error });
});
return [{ json: { inputs, report } }];
