// Node: Finish (Code, run once for all items)
// Success: returns a short summary. Any problem: throws, so the error workflow emails Showtime.
// The message names the venue that failed and the leads that already exist, so the team can
// create the missing lead by hand without duplicating the others.
const { report } = $('Summarise Results').first().json;
const failedCall = r => !r || !!r.error || (Array.isArray(r.errors) && r.errors.length > 0);
const updateFailed = failedCall($('Update HubSpot Contacts').first().json);
const noteFailed = failedCall($json); // output of Create HubSpot Note
const problems = [];

for (const g of report) {
  const created = g.created.map(c => `${c.venue}${c.leadId ? ` (lead ${c.leadId})` : ""}`).join(', ') || 'none';
  if (updateFailed) {
    problems.push(`${g.who}: leads created: ${created}. The HubSpot update FAILED, so the contact was not updated. Do NOT re-trigger: update the contact by hand (lead ID, status, clear the form, n8n_trigger = false).`);
  } else if (g.outcome !== 'synced') {
    const failed = g.failed.map(f => `${f.venue}: ${f.error}`).join('\n    ');
    const fix = g.outcome === 'partial'
      ? 'Create the failed venue(s) by hand in Tripleseat. Then clear tripleseat_sync_status and set n8n_trigger to false on the contact. Do NOT re-trigger: that would duplicate the leads above.'
      : 'No lead was created. Fix the cause, then on the contact set n8n_trigger to false, save, then true.';
    problems.push(`${g.who}: ${g.outcome.toUpperCase()}.\n  Created (do NOT recreate): ${created}\n  FAILED:\n    ${failed}\n  ${fix}`);
  }
}
if (noteFailed && !problems.length) problems.push('The leads were created and the contact was updated, but the HubSpot NOTE could not be created (check the note scopes on the HubSpot Service Key). Nothing else needs doing for the leads.');
if (problems.length) throw new Error(problems.join('\n\n'));
return report.map(g => ({ json: { contactId: g.contactId, outcome: g.outcome, created: g.created } }));
