// BC items + service costs + G/L accounts -> HubSpot product properties, in batches of 100 (the HubSpot search / batch limit).
// Blocked items / accounts are already excluded by the BC filters. Blank BC values are never sent.
const cfg = $('Settings').first().json;
const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const itemMap = $('Fields To Sync').first().json;        // BC item field -> HubSpot property (one row per property)
const costMap = $('Service Cost Fields').first().json;   // BC Service_Costs field -> HubSpot property
const glMap = $('G/L Account Fields').first().json;      // BC account field -> HubSpot property
const stockMap = $('Item Stock Fields').first().json;   // BC Item_Card stock field -> HubSpot property
const typeMap = asObj(cfg.typeMap);                      // BC item type -> HubSpot product type
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());

const rows = $input.all().flatMap((i) => i.json.value || []).map((it) => {
  // which BC table is this row from?
  const src = it.Code !== undefined ? 'cost' : it.No !== undefined ? 'stock' : it.accountType !== undefined ? 'gl' : 'item';
  const map = src === 'cost' ? costMap : src === 'stock' ? stockMap : src === 'gl' ? glMap : itemMap;
  const sku = norm(src === 'cost' ? it.Code : src === 'stock' ? it.No : it.number);
  if (!sku) return null;
  const properties = { hs_sku: sku };
  for (const [bcField, hsProp] of Object.entries(map)) {
    let v;
    if (src === 'item' && bcField === 'type') v = typeMap[norm(it.type)] || '';
    else if (hsProp === 'hs_cost_of_goods_sold') v = Number(it[bcField]) > 0 ? String(Number(it[bcField])) : '';   // 0 = no cost in BC
    else if (typeof it[bcField] === 'number') v = String(it[bcField]);                                            // any numeric BC field (price, ...)
    else v = norm(it[bcField]);
    if (v !== '') properties[hsProp] = v;
  }
  if (src === 'cost') {
    properties.hs_product_type = norm(cfg.serviceCostType);
    if (!properties.name) properties.name = sku;
  }
  if (src === 'gl') {
    properties.hs_product_type = norm(cfg.glAccountType);
    if (!properties.name) properties.name = sku;
  }
  return { sku, properties };
}).filter(Boolean);

// the same SKU can come from two reads (item + its stock quantities): combine into one product
const bySku = new Map();
for (const r of rows) {
  const e = bySku.get(r.sku);
  if (e) Object.assign(e.properties, r.properties); else bySku.set(r.sku, r);
}
rows.length = 0;
rows.push(...bySku.values());

const out = [];
for (let i = 0; i < rows.length; i += 100) {
  const products = rows.slice(i, i + 100);
  out.push({ json: { skus: products.map((p) => p.sku), products } });
}
return out;
