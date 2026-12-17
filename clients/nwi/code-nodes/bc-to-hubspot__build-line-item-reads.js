// Line-item sync, step 3. Collects the existing line item ids from the association reads and
// batches them (100 per HubSpot read). If no deal has any line items, one empty item is sent so
// the compare step still runs (the next IF routes it past the HubSpot read).
const ids = [];
for (const item of $input.all()) {
  for (const r of item.json.results || []) {
    for (const t of r.to || []) {
      const id = String(t.toObjectId ?? t.id ?? '');
      if (id && !ids.includes(id)) ids.push(id);
    }
  }
}
if (!ids.length) return [{ json: { inputs: [] } }];
const out = [];
for (let i = 0; i < ids.length; i += 100) {
  out.push({ json: { inputs: ids.slice(i, i + 100).map((id) => ({ id })) } });
}
return out;
