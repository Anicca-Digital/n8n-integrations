// Node: Collect Records   (all five sync workflows)
// Collapses the per-record Simpro detail results into ONE item: the records that were fetched, plus the ones that
// could not be (deleted in Simpro since they were listed, or a failed fetch). Every fetched record is synced.
const cfg = $('Build Sync Window').first().json;
const ids = $('Build Record List').all().map(i => String(i.json.id));

const records = [];
const skippedGone = [];
const failures = [];

$input.all().forEach((item, k) => {
  // With "continue on error" a failed fetch comes back as an item carrying `error`, paired to its input item.
  const idx = (item.pairedItem && item.pairedItem.item !== undefined) ? item.pairedItem.item : k;
  const simproId = ids[idx];
  const j = item.json ?? {};
  if (j.error !== undefined && (j.ID === undefined || j.ID === null)) {
    const msg = typeof j.error === 'string' ? j.error : JSON.stringify(j.error);
    if (/\b404\b|could not be found|not found/i.test(msg)) skippedGone.push(simproId); // deleted since it was listed
    else failures.push({ type: cfg.recordType, id: simproId, error: msg.slice(0, 300) });
    return;
  }
  if (j.ID === undefined || j.ID === null) {
    failures.push({ type: cfg.recordType, id: simproId, error: 'Simpro returned a record with no ID' });
    return;
  }
  // Optional (cfg.keepFields): keep only the listed fields (lists of objects are cut down to their IDs), so the run holds far less data.
  records.push(cfg.keepFields ? Object.fromEntries(cfg.keepFields.filter(k => j[k] !== undefined).map(k => [k, Array.isArray(j[k]) ? j[k].map(x => (x && typeof x === 'object' && 'ID' in x) ? { ID: x.ID } : x) : j[k]])) : j);
});

// Optional (cfg.ignoreInvalidEmail, Contacts): leading/trailing spaces are removed from the email, then an email HubSpot
// would reject (not an address, two addresses in one field, spaces inside ...) is IGNORED: the contact is still synced, just without an email. Counted in invalidEmails.
const invalidEmails = [];
if (cfg.ignoreInvalidEmail) {
  const validEmail = /^[^\s@,;<>()]+@[^\s@,;<>()]+\.[^\s@,;<>()]{2,}$/;
  for (let i = 0; i < records.length; i++) {
    const raw = String(records[i].Email ?? '');
    // All invisible characters (spaces, non-breaking, zero-width, direction marks, control) are removed, the contact keeps its email. An address that still has non-ASCII characters is ignored (HubSpot refuses it).
    const e = raw.replace(/[\p{Cf}\p{Cc}\p{Z}]/gu, '').trim();
    if (e && (!validEmail.test(e) || /[^\x21-\x7E]/.test(e))) {
      invalidEmails.push({ id: String(records[i].ID), email: e.slice(0, 80) });
      records[i] = { ...records[i], Email: '' };
    } else if (e !== raw) {
      records[i] = { ...records[i], Email: e };
    }
  }
}

// Optional (cfg.dedupeByEmail, Contacts): Simpro keeps one contact per customer, so the same person can appear several
// times with one email. HubSpot holds one contact per email, so only the FIRST contact per email is synced; the rest
// are skipped and counted in the run summary (skippedDuplicates).
const skippedDuplicates = [];
let kept = records;
if (cfg.dedupeByEmail) {
  const seenEmail = new Set();
  kept = [];
  for (const r of records) {
    const e = String(r.Email ?? '').trim().toLowerCase();
    if (e && seenEmail.has(e)) { skippedDuplicates.push({ id: String(r.ID), email: e, reason: 'same email twice in this run' }); continue; }
    if (e) seenEmail.add(e);
    kept.push(r);
  }
}

// Optional (cfg.requireZone, Sites): HubSpot refuses to create a Site without a zone. A site with no Zone in Simpro
// is skipped and listed (skippedInvalid) unless cfg.defaultZone is set, which is then used for it instead.
const skippedInvalid = [];
if (cfg.requireZone && !cfg.defaultZone) {
  kept = kept.filter((r) => {
    if (r.Zone && r.Zone.ID !== undefined && r.Zone.ID !== null) return true;
    skippedInvalid.push({ id: String(r.ID), reason: 'no Zone in Simpro (HubSpot needs a zone to create a site); set defaultZone in Build Sync Window to sync it' });
    return false;
  });
}

return [{ json: { fetched: ids.length, records: kept, skippedGone, skippedDuplicates, skippedInvalid, invalidEmails, failures } }];
