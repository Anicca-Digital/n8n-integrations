// Every HubSpot company (all pages) -> the ones that still need a domain, in batches for the association read.
// With overwriteExistingDomain = false (default) only companies with a blank domain are looked at.
const cfg = $('Settings').first().json;
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const need = $input.all()
  .flatMap((i) => i.json.results || [])
  .filter((c) => cfg.overwriteExistingDomain || !norm(c.properties.domain));
const size = Number(cfg.associationBatchSize) || 500;
const out = [];
for (let i = 0; i < need.length; i += size) out.push({ json: { ids: need.slice(i, i + size).map((c) => c.id) } });
return out;
