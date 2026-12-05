// Daily contact sync, step 2. With the HubSpot company of each BC customer now known:
//  - NEW contacts are created already associated to their company (primary company), in the same call
//  - EXISTING contacts are associated to their company (default association: safe to repeat)
// Contacts whose BC customer has no HubSpot company (blocked / not yet synced) are skipped.
const cfg = $('Workflow Config').first().json;
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const plans = $('Plan Contact Writes').all().filter((i) => i.json.op === 'plan');
// HUBSPOT_DEFINED type 1 = contact -> company (primary), so the company becomes the contact's primary company.
const primaryCompany = (id) => ({ to: { id }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 1 }] });

return $input.all().flatMap((item, i) => {
  const companyId = {};
  for (const r of item.json.results || []) companyId[norm(r.properties[cfg.companyMatchProperty])] = r.id;
  const plan = plans[i].json;
  const creates = plan.candidates
    .filter((c) => companyId[c.customerNumber])
    .map((c) => ({ properties: c.properties, associations: [primaryCompany(companyId[c.customerNumber])] }));
  const associations = plan.links
    .filter((l) => companyId[l.customerNumber])
    .map((l) => ({ from: { id: l.hsId }, to: { id: companyId[l.customerNumber] } }));
  const out = [];
  if (creates.length) out.push({ json: { op: 'create', inputs: creates } });
  if (associations.length) out.push({ json: { op: 'associate', inputs: associations } });
  return out;
});
