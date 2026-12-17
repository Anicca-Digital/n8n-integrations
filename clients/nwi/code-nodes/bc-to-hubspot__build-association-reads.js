// Line-item sync, step 2. Runs once (after all BC line pages are read).
// Builds the HubSpot v4 association reads: which line items are attached to each matched deal.
// HubSpot allows up to 1000 deals per call.
const cfg = $('Settings').first().json;
const ids = [];
for (const item of $('Find Matching Deals').all()) {
  for (const deal of item.json.results || []) {
    if (String(deal.properties[cfg.matchProperty] || '').trim()) ids.push({ id: String(deal.id) });
  }
}
const out = [];
for (let i = 0; i < ids.length; i += 1000) out.push({ json: { inputs: ids.slice(i, i + 1000) } });
return out;
