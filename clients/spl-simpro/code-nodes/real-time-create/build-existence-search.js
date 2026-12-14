// Node: Build Existence Search   ([SPL] Simpro -> HubSpot (Real Time))
// Builds the HubSpot search that answers "is this record already in HubSpot?"
// (a contact is also matched on its email, see Check Is New).
const cfg = $('Workflow Config').first().json;
const rec = $input.first().json;
const o = cfg.objects[cfg.type];
const email = String(rec.Email ?? '').trim().toLowerCase();
const filterGroups = [{ filters: [{ propertyName: o.idProperty, operator: 'EQ', value: String(rec.ID) }] }];
const properties = [o.idProperty];
if (cfg.type === 'contact') {
  properties.push('email');
  if (email) filterGroups.push({ filters: [{ propertyName: 'email', operator: 'EQ', value: email }] });
}
return [{ json: { url: cfg.hubspotApiBase + '/' + o.path + '/search', body: { filterGroups, properties, limit: 5 } } }];
