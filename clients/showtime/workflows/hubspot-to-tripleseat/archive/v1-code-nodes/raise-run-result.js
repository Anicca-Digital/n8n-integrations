// Node: Raise Run Result (Code, run once for all items)
// Success: returns a summary per contact. Any problem: throws, which fires the error workflow
// (email to Showtime). The message says what was created so nobody creates it twice.
const planned = $('Build HubSpot Update').all();
const written = $input.all();
const problems = [];
const summary = [];

planned.forEach((p, idx) => {
  const u = p.json;
  const w = written[idx] ? written[idx].json : {};
  const leads = u.created.map(c => `${c.venue}=${c.leadId}`).join(', ') || 'none';
  if (w.error) {
    problems.push(
      `Contact ${u.contactId}: leads created (${leads}) but the HubSpot update failed: ` +
      `${typeof w.error === 'string' ? w.error : (w.error.message || JSON.stringify(w.error))}. ` +
      `Do NOT retry: update the contact by hand (lead ID, status, clear form, n8n_trigger = false).`
    );
  } else if (u.outcome !== 'synced') {
    const bad = u.failed.map(f => `${f.venue}: ${f.error}`).join(' | ');
    problems.push(
      `Contact ${u.contactId}: ${u.outcome.toUpperCase()}. Leads created: ${leads}. Failed: ${bad}. ` +
      `Form data and n8n_trigger were left in place. Review Tripleseat, clear tripleseat_sync_status, ` +
      `set n8n_trigger to false then true to retry.`
    );
  } else {
    summary.push({ json: { contactId: u.contactId, outcome: 'synced', leads } });
  }
});

if (problems.length) throw new Error(problems.join('\n'));
return summary;
