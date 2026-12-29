// Node: Build Line Items   ([SPL] Simpro -> HubSpot (Real Time))
// One HubSpot line item per Simpro cost center, linked to the new deal. Same fields as the old sub-workflows,
// but the price is the GST-EXCLUSIVE total (Total.ExTax). Batches of 100. No cost centers = the branch ends.
const cfg = $('Workflow Config').first().json;
const dealId = String($('Create Record in HubSpot').first().json.id);
const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

// HubSpot refuses a negative line item price (whole batch fails): a negative cost center total is sent as price 0 and the real figure is added to the line item name.
const linePrice = (c) => { const v = Number(c.Total.ExTax); return Number.isFinite(v) && v < 0 ? '0' : c.Total.ExTax.toString(); };
const lineName = (c) => { const n = c.Name ?? c.CostCenter.Name; const v = Number(c.Total.ExTax); return Number.isFinite(v) && v < 0 ? n + ' (Simpro total ' + v + ' ex GST)' : n; };
const costCenters = $input.all().map(i => i.json).filter(c => c && c.ID);
const inputs = costCenters.map(c => ({
  properties: {
    name: lineName(c),
    quantity: '1',
    price: linePrice(c),
    cost_centre: String(c.CostCenter.Name ?? c.CostCenter.ID), // the cost center NAME (falls back to the ID if Simpro sends no name)
    simpro_id: c.ID.toString(),
  },
  associations: [{ to: { id: dealId }, types: [{ associationCategory: 'HUBSPOT_DEFINED', associationTypeId: 20 }] }],
}));
return chunk(inputs, 100).map((part, n) => ({
  json: { url: cfg.hubspotApiBase + '/crm/objects/2026-09/line_items/batch/create', body: { inputs: part }, meta: { batch: n + 1, count: part.length } },
}));
