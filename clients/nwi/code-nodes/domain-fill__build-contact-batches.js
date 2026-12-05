// The contacts associated with each company (up to maxContactsPerCompany each) -> batches of 100 contact ids
// for one email read each. A "none" item is always added so the flow carries on even when no contact is found
// (the company's own email field is still checked in the last step).
const cfg = $('Settings').first().json;
const max = Number(cfg.maxContactsPerCompany) || 10;
const ids = new Set();
for (const item of $input.all()) {
  for (const row of item.json.results || []) {
    for (const to of (row.to || []).slice(0, max)) ids.add(String(to.toObjectId));
  }
}
const list = [...ids];
const out = [];
for (let i = 0; i < list.length; i += 100) out.push({ json: { op: 'read', ids: list.slice(i, i + 100) } });
out.push({ json: { op: 'none' } });
return out;
