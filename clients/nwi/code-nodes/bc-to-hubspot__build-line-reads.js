// Line-item sync, step 1. Takes every HubSpot deal found by "Find Matching Deals" and builds the
// BC read batches for their sales lines (one OData filter per batch of orders).
// No matching deals = no items, so the line branch simply ends.
const cfg = $('Settings').first().json;
const size = Number(cfg.batchSize) || 50;
const numbers = [];
for (const item of $input.all()) {
  for (const deal of item.json.results || []) {
    const n = String(deal.properties[cfg.matchProperty] || '').trim();
    if (n && !numbers.includes(n)) numbers.push(n);
  }
}
const out = [];
for (let i = 0; i < numbers.length; i += size) {
  const chunk = numbers.slice(i, i + size);
  out.push({ json: {
    numbers: chunk,
    filter: `Document_Type eq 'Order' and (${chunk.map((n) => `Document_No eq '${n}'`).join(' or ')})`,
  } });
}
return out;
