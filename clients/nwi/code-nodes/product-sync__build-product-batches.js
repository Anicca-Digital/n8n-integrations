// BC items -> HubSpot product properties, in batches of 100 (the HubSpot search / batch limit).
// Blocked items are already excluded by the BC filter. Blank BC values are never sent.
const cfg = $('Settings').first().json;
const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const map = $('Fields To Sync').first().json;   // BC item field -> HubSpot product property (one row per property)
const typeMap = asObj(cfg.typeMap);             // BC type -> HubSpot product type
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());

const rows = $input.all().flatMap((i) => i.json.value || []).filter((it) => norm(it.number)).map((it) => {
  const properties = { hs_sku: norm(it.number) };
  for (const [bcField, hsProp] of Object.entries(map)) {
    let v;
    if (bcField === 'type') v = typeMap[norm(it.type)] || '';
    else if (hsProp === 'hs_cost_of_goods_sold') v = Number(it[bcField]) > 0 ? String(Number(it[bcField])) : '';   // 0 = no cost in BC
    else if (typeof it[bcField] === 'number') v = String(it[bcField]);                                            // any numeric BC field (price, ...)
    else v = norm(it[bcField]);
    if (v !== '') properties[hsProp] = v;
  }
  return { sku: properties.hs_sku, properties };
});

const out = [];
for (let i = 0; i < rows.length; i += 100) {
  const products = rows.slice(i, i + 100);
  out.push({ json: { skus: products.map((p) => p.sku), products } });
}
return out;
