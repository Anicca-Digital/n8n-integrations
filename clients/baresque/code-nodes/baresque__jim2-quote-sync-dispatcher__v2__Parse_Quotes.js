// Jim2 returns the JSON:API body as text in `data`. One item per record. The long text fields (terms and conditions, notes, addresses) are dropped to keep the run light: only the id, status and the relationships are needed here.
const DROP = ['FooterText', 'HeaderText', 'InvoiceDesc', 'FaultDesc', 'SerialNo', 'quoteDetails'];
const skip = $('Settings').first().json.skipStatuses || [];
const norm = (v) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const out = [];
for (const item of $input.all()) {
  const body = typeof item.json.data === 'string' ? JSON.parse(item.json.data) : item.json;
  for (const rec of (body.data || [])) {
    if (skip.includes(norm(rec.attributes?.Status))) continue;   // never pushed to HubSpot
    for (const k of DROP) delete rec.attributes?.[k];
    out.push({ json: rec });
  }
}
return out;