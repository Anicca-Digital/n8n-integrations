// BAR001:Baresque | TRIGGER | Sync Jim2 Quotes to HubSpot (v2) | node: Parse Quotes
// Source of truth is the workflow JSON; keep this copy in step.
// Jim2 returns the JSON:API body as text in `data`. Turn each record into its own item.
const out = [];
for (const item of $input.all()) {
  const body = typeof item.json.data === 'string' ? JSON.parse(item.json.data) : item.json;
  for (const rec of (body.data || [])) out.push({ json: rec });
}
return out;
