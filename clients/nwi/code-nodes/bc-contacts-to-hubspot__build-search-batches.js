// The BC contact card (one bulk read) holds every field we sync; the changed-contacts list (one API call)
// says which contacts changed. Keep the card rows of the changed contacts and group them into batches of 100,
// the HubSpot search limit. No changed contacts = no output, so the run ends here.
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const changed = new Set($('List Changed BC Contacts').all().flatMap((i) => i.json.value || []).map((c) => norm(c.number)));
const contacts = $input.all()
  .flatMap((i) => i.json.value || [])
  .filter((c) => changed.has(norm(c.No)));
const out = [];
for (let i = 0; i < contacts.length; i += 100) {
  const batch = contacts.slice(i, i + 100);
  out.push({ json: { numbers: batch.map((c) => norm(c.No)), contacts: batch } });
}
return out;
