// Daily contact sync, step 2. With the HubSpot company of each BC customer and any existing HubSpot contact
// with the same email now known:
//  - NEW contacts are created already associated to their company (primary company), in the same call
//  - a "new" contact whose email already exists in HubSpot (created by hand, a form, the deal sync...) is NOT
//    created (HubSpot allows one contact per email): that contact is UPDATED with the BC number and values, and linked
//  - EXISTING contacts are associated to their company (default association: safe to repeat)
// Contacts whose BC customer has no HubSpot company (blocked / not yet synced) are skipped.
// Two BC contacts sharing one email: the first keeps it, the others are created without an email.
const cfg = $('Settings').first().json;
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const plans = $('Plan Contact Writes').all().filter((i) => i.json.op === 'plan');
const companies = $('Find Companies For Contacts').all();
// HUBSPOT_DEFINED type 1 = contact -> company (primary), so the company becomes the contact's primary company.
const primaryCompany = (id) => ({ to: { id }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 1 }] });

return $input.all().flatMap((item, i) => {
  const companyId = {};
  for (const r of companies[i].json.results || []) companyId[norm(r.properties[cfg.companyMatchProperty])] = r.id;
  const byEmail = {};
  for (const r of item.json.results || []) byEmail[norm(r.properties.email).toLowerCase()] = r;
  const plan = plans[i].json;
  const creates = [], claims = [], associations = [];
  const used = new Set();
  for (const c of plan.candidates) {
    const cid = companyId[c.customerNumber];
    if (!cid) continue;
    const email = norm(c.properties.email).toLowerCase();
    const props = { ...c.properties };
    const hs = email ? byEmail[email] : null;
    const owner = hs ? norm(hs.properties[cfg.matchProperty]) : '';
    if (hs && (!owner || owner === c.number)) {                  // the HubSpot contact is free to claim
      claims.push({ id: hs.id, properties: props });
      associations.push({ from: { id: hs.id }, to: { id: cid } });
      used.add(email);
      continue;
    }
    if (email && (hs || used.has(email))) delete props.email;    // email taken by another BC contact: create without it
    else if (email) used.add(email);
    creates.push({ properties: props, associations: [primaryCompany(cid)] });
  }
  for (const l of plan.links) if (companyId[l.customerNumber]) associations.push({ from: { id: l.hsId }, to: { id: companyId[l.customerNumber] } });
  const out = [];
  if (creates.length) out.push({ json: { op: 'create', inputs: creates } });
  if (claims.length) out.push({ json: { op: 'update', inputs: claims } });
  if (associations.length) out.push({ json: { op: 'associate', inputs: associations } });
  return out;
});
