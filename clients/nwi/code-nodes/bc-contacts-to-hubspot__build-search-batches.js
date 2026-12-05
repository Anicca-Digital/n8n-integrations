// All BC Person contacts changed in the window (one paged BC read) -> batches of 100, the HubSpot
// search limit, so one search call covers 100 contacts. No contacts = no output, so the run ends here.
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const contacts = $input.all().flatMap((i) => i.json.value || []).filter((c) => norm(c.No));
const out = [];
for (let i = 0; i < contacts.length; i += 100) {
  const batch = contacts.slice(i, i + 100);
  out.push({ json: { numbers: batch.map((c) => norm(c.No)), contacts: batch } });
}
return out;
