// Node: Summarise Per Contact (Code, run once for all items)
// Groups the lead results back to one item per contact (HubSpot can batch contacts).
// Outcome: synced = every venue created, partial = some created, failed = none created.
const groups = new Map();
for (const i of $input.all()) {
  const r = i.json;
  if (!groups.has(r.contactId)) groups.set(r.contactId, []);
  groups.get(r.contactId).push(r);
}
return [...groups.entries()].map(([contactId, results]) => {
  const created = results.filter(r => r.ok).map(r => ({ venue: r.venue, leadId: r.leadId }));
  const failed = results.filter(r => !r.ok).map(r => ({ venue: r.venue, error: r.error }));
  const outcome = failed.length === 0 ? 'synced' : created.length ? 'partial' : 'failed';
  return { json: { contactId, outcome, created, failed, firstLeadId: created.length ? created[0].leadId : '' } };
});
