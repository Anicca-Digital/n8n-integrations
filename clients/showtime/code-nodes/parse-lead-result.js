// Node: Parse Lead Result (Code, run once for each item)
// Every Create Tripleseat Lead call lands here, success or failure, so one failed venue
// does not hide the venues that were created. Never throws: the summary node decides.
const src = $('Build Lead Payloads').item.json;
const r = $json;
const base = { contactId: src.contactId, venue: src.venue };
const fail = error => ({ json: { ...base, ok: false, leadId: null, error: String(error).slice(0, 500) } });

if (r.error) {
  return fail(typeof r.error === 'string' ? r.error : (r.error.message || JSON.stringify(r.error)));
}
let body = r.body;
if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { /* keep text */ } }
if (r.statusCode < 200 || r.statusCode >= 300) {
  return fail(`HTTP ${r.statusCode}: ${typeof body === 'string' ? body : JSON.stringify(body)}`);
}
// UNVERIFIED response shape: confirm the lead ID field against the Tripleseat docs / a real response.
const leadId = body && (body.lead_id ?? body.id ?? (body.lead && body.lead.id) ?? (body.results && body.results.id));
if (!leadId) {
  return fail(`HTTP ${r.statusCode} but no lead ID found in the response: ${typeof body === 'string' ? body : JSON.stringify(body)}`);
}
return { json: { ...base, ok: true, leadId: String(leadId), error: null } };
