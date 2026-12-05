// For each batch of 100 contacts: contacts missing in HubSpot are CREATED, already associated to their
// company in the same call (so no separate association calls are needed); contacts already there
// (matched on business_central_record_id) are UPDATED, but only the properties whose value differs.
// BC wins; blanks are never sent.
const cfg = $('Workflow Config').first().json;
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const batches = $('Build Company Map And Contact Batches').all();
// HUBSPOT_DEFINED type 1 = contact -> company (primary), so the company becomes the contact's primary company.
const primaryCompany = (id) => ({ to: { id }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 1 }] });

return $input.all().flatMap((item, i) => {
  const batch = batches[i].json;
  const found = {};
  for (const r of item.json.results || []) found[norm(r.properties[cfg.contactMatchProperty])] = r;

  const creates = [], updates = [];
  for (const c of batch.contacts) {
    const hs = found[c.number];
    if (!hs) { creates.push({ properties: c.properties, associations: [primaryCompany(c.companyId)] }); continue; }
    const properties = {};
    for (const [prop, value] of Object.entries(c.properties)) {
      if (prop === cfg.contactMatchProperty) continue;
      const same = prop === 'email' ? norm(value).toLowerCase() === norm(hs.properties[prop]).toLowerCase() : norm(value) === norm(hs.properties[prop]);
      if (!same) properties[prop] = value;
    }
    if (Object.keys(properties).length) updates.push({ id: hs.id, properties });
  }
  const out = [];
  if (creates.length) out.push({ json: { op: 'create', inputs: creates } });
  if (updates.length) out.push({ json: { op: 'update', inputs: updates } });
  return out;
});
