// Node: Finish (Code, run once for all items)
// Success: returns a short summary. Any problem: throws, so the error workflow emails Showtime.
const { report } = $('Summarise Results').first().json;
const r = $json || {};
const updateFailed = !r || !!r.error || (Array.isArray(r.errors) && r.errors.length > 0);
const problems = [];

for (const g of report) {
  if (g.ok && updateFailed) {
    problems.push(`${g.who}: the lead WAS created in Tripleseat (venues: ${g.venues.join(', ')}${g.leadId ? `, lead ${g.leadId}` : ''}) but the HubSpot update FAILED. Do NOT re-trigger: update the contact by hand (lead ID, status, clear the form, n8n_trigger = false).`);
  } else if (!g.ok) {
    problems.push(`${g.who}: FAILED. No lead was created (venues: ${g.venues.join(', ')}).\n  Reason: ${g.error}\n  Fix the cause, then on the contact set n8n_trigger to false, save, then true.`);
  }
}
if (problems.length) throw new Error(problems.join('\n\n'));
return report.map(g => ({ json: { contactId: g.contactId, leadId: g.leadId, venues: g.venues } }));
