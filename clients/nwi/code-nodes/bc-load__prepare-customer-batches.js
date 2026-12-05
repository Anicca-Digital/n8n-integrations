// All BC customers -> HubSpot company payloads, in batches of 100.
// Skips blocked customers and customers without a name.
const cfg = $('Workflow Config').first().json;
const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const map = asObj(cfg.companyFieldMap);       // BC Customer_Card field -> HubSpot company property
const countries = asObj(cfg.countryMap);      // 'australia' -> 'AU'
const title = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const countryName = Object.fromEntries(Object.entries(countries).map(([n, c]) => [c, title(n)]));
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
// HubSpot rejects the WHOLE batch if one email is malformed. BC email fields can hold several addresses
// ("a@x.io; b@x.io"), free text or invisible characters, so keep the first strictly valid ASCII address
// (name@domain.tld, TLD of 2+ letters, no stray dots) and drop anything else.
const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const cleanEmail = (v) => (String(v || '').split(/[;,\s]+/).find((e) => EMAIL.test(e) && !e.includes('..') && !e.startsWith('.') && !e.split('@')[0].endsWith('.')) || '');

let customers = [];
for (const page of $('Read BC Customers').all()) customers = customers.concat(page.json.value || []);
customers = customers.filter((c) => !norm(c.Blocked) && norm(c.Name));   // skip blocked + nameless

const dropped = [];
const rows = customers.map((c) => {
  const properties = { [cfg.companyMatchProperty]: norm(c.No) };
  for (const [bcField, hsProp] of Object.entries(map)) {
    let v = norm(c[bcField]);
    if (hsProp === 'email' || hsProp === 'invoice_email') {
      const clean = cleanEmail(v);
      if (v && !clean) dropped.push({ customer: norm(c.No), field: hsProp, value: v });   // listed in this node's output
      v = clean;
    }
    if (!v) continue;                                            // blank in BC: not sent
    if (bcField === 'Country_Region_Code') v = countryName[v.toUpperCase()] || v;
    properties[hsProp] = v;
  }
  return { number: norm(c.No), properties };
});

const out = [];
for (let i = 0; i < rows.length; i += 100) {
  const customersBatch = rows.slice(i, i + 100);
  out.push({ json: { numbers: customersBatch.map((r) => r.number), customers: customersBatch, droppedEmails: dropped.filter((d) => customersBatch.some((r) => r.number === d.customer)) } });
}
return out;
