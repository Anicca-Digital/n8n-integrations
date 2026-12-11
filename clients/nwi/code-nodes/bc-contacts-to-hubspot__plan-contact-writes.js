// Daily contact sync, step 1. For each batch of changed BC Person contacts:
//  - already in HubSpot (matched on business_central_record_id) -> UPDATE, only properties that differ
//  - a "plan" item with the new contacts AND the existing ones, plus the BC customers they belong to
//    (companies are looked up next, so every contact can be associated to its company)
// BC wins; blanks are never sent. First name / surname are taken from the BC contact name.
const cfg = $('Settings').first().json;
const map = $('Fields To Sync').first().json;   // BC contact card field -> HubSpot contact property (one row per property)
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const countries = asObj(cfg.countryMap);    // 'australia' -> 'AU'
const title = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const countryName = Object.fromEntries(Object.entries(countries).map(([n, c]) => [c, title(n)]));   // 'AU' -> 'Australia'
const toCode = (v) => { const s = norm(v); return /^[A-Za-z]{2}$/.test(s) ? s.toUpperCase() : (countries[s.toLowerCase()] || s); };
// HubSpot rejects the WHOLE batch if one email is malformed. BC email fields can hold several addresses
// ("a@x.io; b@x.io"), free text or invisible characters, so keep the first strictly valid ASCII address
// (name@domain.tld, TLD of 2+ letters, no stray dots) and drop anything else.
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const cleanEmail = (v) => (String(v || '').split(/[;,\s]+/).find((e) => EMAIL.test(e) && !e.includes('..') && !e.startsWith('.') && !e.split('@')[0].endsWith('.')) || '');
const batches = $('Build Search Batches').all();

return $input.all().flatMap((item, i) => {
  const found = {};
  for (const r of item.json.results || []) found[norm(r.properties[cfg.matchProperty])] = r;
  const updates = [], candidates = [], links = [];
  for (const bc of batches[i].json.contacts) {
    const number = norm(bc.No);
    const hs = found[number];
    const properties = {};
    for (const [bcField, hsProp] of Object.entries(map)) {
      let v = norm(bc[bcField]);
      if (/email/i.test(hsProp)) v = cleanEmail(v);   // any mapped HubSpot property with "email" in its name
      if (v && bcField === 'Country_Region_Code') v = countryName[v.toUpperCase()] || v;   // BC holds a code (AU), HubSpot a name (Australia)
      if (v) properties[hsProp] = v;
    }
    // The BC contact card has only a full name: split it at the first space into first / last name
    // ("Yeran Hettiarachchy" -> Yeran / Hettiarachchy; a one-word name like "ACCOUNTS" is the first name).
    // Leave nameFirstProperty / nameLastProperty blank in Settings to skip names.
    const full = norm(bc.Name);
    const space = full.indexOf(' ');
    if (cfg.nameFirstProperty && full) properties[cfg.nameFirstProperty] = space < 0 ? full : full.slice(0, space);
    if (cfg.nameLastProperty && space >= 0) properties[cfg.nameLastProperty] = full.slice(space + 1).trim();
    if (!hs) {
      candidates.push({ number, customerNumber: norm(bc.IntegrationCustomerNo), properties: { [cfg.matchProperty]: number, ...properties } });
      continue;
    }
    if (norm(bc.IntegrationCustomerNo)) links.push({ number, hsId: hs.id, customerNumber: norm(bc.IntegrationCustomerNo) });
    const changed = {};
    for (const [prop, value] of Object.entries(properties)) {
      const cur = norm(hs.properties[prop]);
      const same = prop === 'email' ? value.toLowerCase() === cur.toLowerCase() : prop === 'country' ? toCode(value) === toCode(cur) : value === cur;
      if (!same) changed[prop] = value;
    }
    if (Object.keys(changed).length) updates.push({ id: hs.id, properties: changed });
  }
  const withCustomer = candidates.filter((c) => c.customerNumber);   // only contacts we can link to a customer
  const out = [];
  if (updates.length) out.push({ json: { op: 'update', inputs: updates } });
  if (withCustomer.length || links.length) {
    const customerNumbers = [...new Set([...withCustomer, ...links].map((c) => c.customerNumber))];
    const emails = [...new Set(withCustomer.map((c) => norm(c.properties.email).toLowerCase()).filter(Boolean))];   // to find contacts HubSpot already has under that email
    out.push({ json: { op: 'plan', candidates: withCustomer, links, customerNumbers, emails } });
  }
  return out;
});
