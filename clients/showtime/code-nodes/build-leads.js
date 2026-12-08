// Node: Build Leads (Code, run once for all items)
// FAN-OUT: one contact becomes one lead per ticked venue. Everything after this node
// runs once per lead until Summarise Results.
// Stops the whole run with a clear message on the first problem (missing field, no venue,
// half-synced contact). Contacts in the same HubSpot batch keep n8n_trigger = true.
// Field names and the custom field format follow the Tripleseat Lead Form API docs (checked 2026-12-07).
const cfg = $('Settings').first().json;
const isTodo = v => String(v ?? '').startsWith('TODO');
const out = [];

const formatDate = v => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  const d = /^\d{9,}$/.test(s) ? new Date(Number(s)) : new Date(s.slice(0, 10) + 'T00:00:00Z');
  if (isNaN(d)) throw new Error(`Cannot read the date "${s}".`);
  const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, '0'), day = String(d.getUTCDate()).padStart(2, '0');
  const fmt = String(cfg.tripleseatDateFormat || 'DD-MM-YYYY');
  return fmt.replace('YYYY', y).replace('MM', m).replace('DD', day); // any mix of YYYY, MM, DD and separators
};
const yesNo = v => (v === 'true' ? 'Yes' : v === 'false' ? 'No' : v);

for (const c of ($json.results || [])) {
  const p = c.properties || {};
  const get = k => String(k ? (p[k] ?? '') : '').trim();
  if (get('n8n_trigger') !== 'true') continue; // late or duplicate event

  const who = `Contact ${c.id} (${get('firstname')} ${get('lastname')}, ${get('email')})`;
  if (get('tripleseat_sync_status') === cfg.syncStatusValues.partial) {
    throw new Error(`${who}: an earlier run created only some leads (tripleseat_sync_status = "${cfg.syncStatusValues.partial}"). Review the leads in Tripleseat, clear tripleseat_sync_status, then retry. Skipped to avoid duplicate leads.`);
  }

  // Everything comes from the one Settings map (Tripleseat field -> HubSpot property):
  //   location_id       the venue property (split on ";" into one lead per venue)
  //   custom_<ID>       a Tripleseat custom field, e.g. custom_198881
  //   anything else     a standard Tripleseat lead field
  const base = {}, custom = [];
  let venueProp = '';
  for (const [tsField, hsProp] of Object.entries(cfg.leadFieldMap)) {
    if (tsField === 'location_id') { venueProp = hsProp; continue; }
    if (tsField.startsWith('custom_')) {
      const id = tsField.slice('custom_'.length);
      let v = yesNo(get(hsProp));
      // Dropdown fields only accept Tripleseat's exact option text. Match on the digits (and +) for ranges, so "$200-$250 per person" finds "$200 - $250"; other values match ignoring case and spaces.
      const options = (cfg.customFieldOptions || {})[id];
      if (v && Array.isArray(options)) {
        const norm = s => { const x = String(s).toLowerCase(); return /\d/.test(x) ? x.replace(/[^\d+]/g, '') : x.replace(/\s/g, ''); };
        const hit = options.find(o => norm(o) === norm(v));
        if (!hit) throw new Error(`${who}: "${v}" is not a Tripleseat option for custom field ${id} (${hsProp}). Allowed: ${options.join(' | ')}. Nothing was created or cleared.`);
        v = hit;
      }
      // Tripleseat format: custom_field_values_attributes = [{ id: "", custom_field_id, value }]
      if (v) custom.push({ id: '', custom_field_id: Number(id), value: v });
      continue;
    }
    base[tsField] = tsField === 'event_date' ? formatDate(p[hsProp]) : get(hsProp);
  }
  const missing = ['first_name', 'last_name', 'email_address', 'phone_number'].filter(f => !base[f]);
  if (missing.length) throw new Error(`${who}: missing required Tripleseat field(s): ${missing.join(', ')}. Nothing was created or cleared.`);
  base.lead_source_id = cfg.leadSourceId;
  if (custom.length) base.custom_field_values_attributes = custom;

  // Additional information: the couple's own words, then the partner name on a new line.
  const notes = [
    base.additional_information,
    get(cfg.partnerNameProperty) ? `Partner Name: ${get(cfg.partnerNameProperty)}` : '',
  ].filter(Boolean).join('\n');
  if (notes) base.additional_information = notes;

  if (!venueProp) throw new Error('Settings leadFieldMap has no "location_id" line (the venue property).');
  const venues = [...new Set(get(venueProp).split(';').map(v => v.trim()).filter(Boolean))];
  if (!venues.length) throw new Error(`${who}: no venue selected.`);

  for (const venue of venues) {
    // Tripleseat's location_id is numeric: look the venue up in Settings venueIdMap (empty map = send the name).
    const ids = cfg.venueIdMap || {};
    const key = Object.keys(ids).find(k => k.trim().toLowerCase() === venue.toLowerCase());
    if (Object.keys(ids).length && !key) throw new Error(`${who}: venue "${venue}" is not in Settings venueIdMap (known: ${Object.keys(ids).join(', ')}). Nothing was created or cleared.`);
    const lead = { ...base, location_id: key ? ids[key] : venue };
    for (const k of Object.keys(lead)) if (lead[k] === '' || lead[k] == null) delete lead[k];

    const todo = [['leadSourceId', cfg.leadSourceId], ['tripleseatEndpoint', cfg.tripleseatEndpoint]]
      .filter(([, v]) => isTodo(v)).map(([k]) => k);
    if (todo.length) throw new Error(`${who}, venue "${venue}": Settings still has TODO for ${todo.join(', ')}.`);

    out.push({ json: { contactId: c.id, who, venue, lead } });
  }
}
return out;
