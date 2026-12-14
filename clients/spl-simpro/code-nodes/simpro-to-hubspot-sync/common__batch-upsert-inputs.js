// Node: Build Upsert Batches   (v2 syncs)
// Generic and the same in every sync: it does NOT know any property names. The Field Mapping node (an Edit Fields
// node, one row per HubSpot property) decides WHAT is written. This node only
//   1. leaves out a property whose value is the text __skip__ (use it in a mapping row for "do not touch this
//      property when Simpro has no value"). An EMPTY value is written as empty, which clears the HubSpot field,
//   2. turns every value into text, as the HubSpot API expects,
//   3. groups the records into HubSpot batches (max 100 per call).
const cfg = $('Build Sync Window').first().json;
const skip = (v) => v === null || v === undefined || v === '__skip__';
const keep = (o) => Object.fromEntries(Object.entries(o ?? {}).filter(([, v]) => !skip(v)).map(([k, v]) => [k, String(v)]));
const inputs = $input.all().map(i => ({ idProperty: cfg.idProperty, id: String(i.json.id), properties: keep(i.json.properties) }));
const batches = Array.from({ length: Math.ceil(inputs.length / cfg.hubspotBatchSize) }, (_, n) => inputs.slice(n * cfg.hubspotBatchSize, (n + 1) * cfg.hubspotBatchSize));
return batches.map((part, n) => ({
  json: { url: cfg.objectUrl + '/batch/upsert', body: { inputs: part }, meta: { kind: 'upsert', batch: n + 1, count: part.length } },
}));
