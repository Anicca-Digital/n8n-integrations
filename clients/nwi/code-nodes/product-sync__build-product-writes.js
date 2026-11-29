// For each batch: products missing in HubSpot (matched on hs_sku) are CREATED; products already there are
// UPDATED, but only the properties whose value differs. BC wins; blanks are never sent.
const numeric = new Set(['price', 'hs_cost_of_goods_sold']);
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const batches = $('Build Product Batches').all();

return $input.all().flatMap((item, i) => {
  const found = {};
  for (const r of item.json.results || []) found[norm(r.properties.hs_sku)] = r;
  const creates = [], updates = [];
  for (const p of batches[i].json.products) {
    const hs = found[p.sku];
    if (!hs) {
      if (p.properties.name) creates.push({ properties: p.properties });   // a product needs a name
      continue;
    }
    const changed = {};
    for (const [prop, value] of Object.entries(p.properties)) {
      if (prop === 'hs_sku') continue;
      const cur = hs.properties[prop];
      const same = numeric.has(prop) ? Number(value) === Number(cur) && norm(cur) !== '' : value === norm(cur);
      if (!same) changed[prop] = value;
    }
    if (Object.keys(changed).length) updates.push({ id: hs.id, properties: changed });
  }
  const out = [];
  if (creates.length) out.push({ json: { op: 'create', inputs: creates } });
  if (updates.length) out.push({ json: { op: 'update', inputs: updates } });
  return out;
});
