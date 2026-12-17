// Line-item sync, step 4. BC wins. For each matched deal, compare the BC sales lines with the
// HubSpot line items as a multiset of sku | quantity | price | product type. If they differ, the
// deal's line items are replaced: create every BC line, then archive every old line item.
// Output items: { action: 'create', inputs: [...] } (first) and { action: 'archive', inputs: [...] }.
// Safety: an order with no usable BC lines is skipped (nothing is wiped).
const cfg = $('Settings').first().json;
let typeMap = {};
try { typeMap = JSON.parse(cfg.lineTypeMap || '{}'); } catch (e) { throw new Error('Settings lineTypeMap is not valid JSON'); }
const flat = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : 0; };
const key = (sku, qty, price, type) => [String(sku || '').trim(), num(qty), num(price), type || ''].join('|');

// BC lines by order number
const bcLines = {};
for (const item of $('Read BC Order Lines').all()) {
  for (const l of item.json.value || []) {
    const t = flat(l.Type);
    if (t === 'comment' || !String(l.No || '').trim()) continue;      // comments and blank lines are not products
    (bcLines[String(l.Document_No)] ||= []).push({
      sku: String(l.No).trim(),
      name: String(l.Description || l.No).trim(),
      qty: num(l.Quantity),
      price: num(l.Unit_Price),
      type: typeMap[t] || '',
    });
  }
}

// Existing line items: deal -> [line item ids], line item id -> properties
const dealToLines = {};
for (const item of $('Read Deal Line Item Associations').all()) {
  for (const r of item.json.results || []) {
    dealToLines[String(r.from?.id)] = (r.to || []).map((t) => String(t.toObjectId ?? t.id));
  }
}
const lineProps = {};
for (const item of $input.all()) {
  for (const li of item.json.results || []) lineProps[String(li.id)] = li.properties || {};
}

const creates = [];
const archives = [];
for (const item of $('Find Matching Deals').all()) {
  for (const deal of item.json.results || []) {
    const order = String(deal.properties[cfg.matchProperty] || '').trim();
    const want = bcLines[order];
    if (!want || !want.length) continue;                                // no BC lines: leave HubSpot alone
    const haveIds = dealToLines[String(deal.id)] || [];
    const wantKeys = want.map((l) => key(l.sku, l.qty, l.price, l.type)).sort();
    const haveKeys = haveIds.map((id) => {
      const p = lineProps[id] || {};
      return key(p.hs_sku, p.quantity, p.price, p.hs_product_type);
    }).sort();
    if (wantKeys.join('\n') === haveKeys.join('\n')) continue;          // already identical
    for (const l of want) {
      const properties = { name: l.name, hs_sku: l.sku, quantity: String(l.qty), price: String(l.price) };
      if (l.type) properties.hs_product_type = l.type;
      creates.push({
        properties,
        associations: [{ to: { id: String(deal.id) }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 20 }] }],
      });
    }
    for (const id of haveIds) archives.push({ id });
  }
}

const out = [];
for (let i = 0; i < creates.length; i += 100) out.push({ json: { action: 'create', inputs: creates.slice(i, i + 100) } });
for (let i = 0; i < archives.length; i += 100) out.push({ json: { action: 'archive', inputs: archives.slice(i, i + 100) } });
return out;
