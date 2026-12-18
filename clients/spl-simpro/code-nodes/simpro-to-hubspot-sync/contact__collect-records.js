// Node: Collect Records   ([SPL] Simpro -> HubSpot Contacts Sync)
// Shared email addresses. HubSpot keeps ONE contact per email, while Simpro keeps one contact per customer, so one
// address (for example accounts@company.com) can sit on many Simpro contacts. Instead of failing, ONE HubSpot contact
// holds the address and is linked to EVERY company and site of the Simpro contacts that share it.
//   - The contact that already holds the address in HubSpot (its simpro_contact_id) is the owner. If HubSpot has none yet,
//     the first Simpro contact of this run with that address becomes the owner.
//   - Every other Simpro contact with the same address is NOT written (the owner keeps its name and details);
//     its companies and sites are added to the owner's links (add-only, nothing is ever removed).
//   - An owner that is not part of this run is added as a link-only record ({ ID, Customers, Sites }): the later steps
//     rewrite nothing but its own Simpro ID and add the missing links.
// Output has the same shape as the node before it (Fetched Records) plus sharedEmails (for the run summary).
const cfg = $('Build Sync Window').first().json;
const base = $('Fetched Records').first().json;
const norm = (v) => String(v ?? '').trim().toLowerCase();

// Which Simpro contact holds each email in HubSpot right now? email -> { simproId, hsId }
let lookupFailures = 0; // batches HubSpot answered with a server error (5xx) or 429: those emails are treated as unknown
const holder = {};
for (const item of $input.all()) {
  const r = item.json ?? {};
  if (r.statusCode === 404) continue; // none of these emails exist in HubSpot yet
  if (r.statusCode >= 500 || r.statusCode === 429) { lookupFailures++; continue; }
  if (r.statusCode !== 200 && r.statusCode !== 207) {
    throw new Error('Look Up Emails failed (HTTP ' + r.statusCode + '): ' + String(JSON.stringify(r.body) ?? 'no body').slice(0, 300));
  }
  for (const x of ((r.body && r.body.results) || [])) {
    const email = norm(x.properties && x.properties.email);
    const sid = x.properties ? x.properties[cfg.idProperty] : undefined;
    if (email && sid !== undefined && sid !== null && sid !== '') holder[email] = { simproId: String(sid), hsId: String(x.id) };
  }
}

const byId = {};
for (const rec of base.records) byId[String(rec.ID)] = rec;

// Group this run's contacts by email, in the order they were fetched.
const groups = {};
for (const rec of base.records) {
  const e = norm(rec.Email);
  if (e) (groups[e] = groups[e] ?? []).push(rec);
}

const union = (a, b) => {
  const seen = new Set();
  return [...(a ?? []), ...(b ?? [])].filter(x => {
    const k = String(x && x.ID !== undefined ? x.ID : x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

const aliasOf = {};  // simpro ID of a contact that is NOT written -> simpro ID of the owner
const extra = {};    // owner simpro ID -> { Customers, Sites } added from its aliases
const sharedEmails = [];
for (const [email, group] of Object.entries(groups)) {
  const held = holder[email];
  let ownerId;
  if (held) ownerId = held.simproId;
  else if (group.length > 1) ownerId = String(group[0].ID);
  else continue;
  const aliases = group.filter(r => String(r.ID) !== ownerId);
  if (aliases.length === 0) continue;
  for (const a of aliases) {
    aliasOf[String(a.ID)] = ownerId;
    extra[ownerId] = {
      Customers: union(extra[ownerId] && extra[ownerId].Customers, a.Customers),
      Sites: union(extra[ownerId] && extra[ownerId].Sites, a.Sites),
    };
    sharedEmails.push({ id: String(a.ID), email, owner: ownerId, reason: 'shares the email with Simpro contact ' + ownerId + ': links added to that one HubSpot contact' });
  }
}

const records = [];
for (const rec of base.records) {
  const id = String(rec.ID);
  if (aliasOf[id] !== undefined) continue;
  const add = extra[id];
  records.push(add ? { ...rec, Customers: union(rec.Customers, add.Customers), Sites: union(rec.Sites, add.Sites) } : rec);
}
// Owners that are not in this run: link-only records (only their Simpro ID is written; the links are added).
for (const [ownerId, add] of Object.entries(extra)) {
  if (byId[ownerId] === undefined) records.push({ ID: Number(ownerId), Customers: add.Customers, Sites: add.Sites });
}

return [{ json: { ...base, records, sharedEmails, lookupFailures } }];
