// Node: Collect Records   ([SPL] Simpro -> HubSpot Contacts Sync)
// Takes the fetched Simpro contacts (node Fetched Records) and drops every contact whose email already belongs to a
// DIFFERENT Simpro contact in HubSpot: HubSpot would reject it (the Simpro contact ID is unique) and fail the whole
// batch. Those are skipped and counted in the run summary (skippedDuplicates). A contact whose email is free, or
// already belongs to this same Simpro contact, goes on. Same output shape as Fetched Records.
const cfg = $('Build Sync Window').first().json;
const base = $('Fetched Records').first().json;
let lookupFailures = 0; // batches HubSpot answered with a server error (5xx) or 429
const owner = {}; // email -> Simpro contact ID of the HubSpot contact that holds it
for (const item of $input.all()) {
  const r = item.json ?? {};
  if (r.statusCode === 404) continue; // none of these emails exist in HubSpot yet
  if (r.statusCode >= 500 || r.statusCode === 429) { lookupFailures++; continue; } // HubSpot hiccup on one batch of emails: those contacts go on unchecked (counted in the run summary)
  if (r.statusCode !== 200 && r.statusCode !== 207) {
    throw new Error('Look Up Emails failed (HTTP ' + r.statusCode + '): ' + String(JSON.stringify(r.body) ?? 'no body').slice(0, 300));
  }
  for (const x of ((r.body && r.body.results) || [])) {
    const email = String((x.properties && x.properties.email) ?? '').trim().toLowerCase();
    const sid = x.properties ? x.properties[cfg.idProperty] : undefined;
    if (email && sid !== undefined && sid !== null && sid !== '') owner[email] = String(sid);
  }
}
const records = [];
const skippedDuplicates = [...(base.skippedDuplicates ?? [])];
for (const rec of base.records) {
  const email = String(rec.Email ?? '').trim().toLowerCase();
  if (email && owner[email] !== undefined && owner[email] !== String(rec.ID)) {
    skippedDuplicates.push({ id: String(rec.ID), email, reason: 'email already belongs to Simpro contact ' + owner[email] + ' in HubSpot' });
  } else {
    records.push(rec);
  }
}
return [{ json: { ...base, records, skippedDuplicates, lookupFailures } }];
