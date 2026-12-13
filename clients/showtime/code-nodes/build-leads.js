// Node: Build Leads (Code, run once for all items)
// ONE lead per contact. Other venues of interest and website activity go in Additional Information.
// Stops the whole run with a clear message on the first problem (missing field, no venue,
// unknown venue). Contacts in the same HubSpot batch keep n8n_trigger = true.
// Field names and the custom field format follow the Tripleseat Lead Form API docs (checked 2026-12-07).
const cfg = $('Settings').first().json;
const isTodo = v => String(v ?? '').startsWith('TODO');
const out = [];
// Checkbox answers arrive as HubSpot's internal option values. Get Venue Labels reads the property's options so we can show the labels people see on the form.
const labelOf = {};
for (const o of ($json.options || [])) labelOf[String(o.value).toLowerCase()] = o.label;
const tidy = v => labelOf[v.toLowerCase()] ?? (/^[a-z0-9_]+$/.test(v) && v.includes('_') ? v.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : v);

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

for (const c of ($('Get Contacts').first().json.results || [])) {
  const p = c.properties || {};
  const get = k => String(k ? (p[k] ?? '') : '').trim();
  if (get('n8n_trigger') !== 'true') continue; // late or duplicate event

  const who = `Contact ${c.id} (${get('firstname')} ${get('lastname')}, ${get('email')})`;

  // Everything comes from the one Settings map (Tripleseat field -> HubSpot property):
  //   location_id       the primary venue property (single choice, looked up in venueIdMap)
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

  // Primary venue: the single-select answer becomes the lead's location (Tripleseat wants a numeric ID).
  if (!venueProp) throw new Error('Settings leadFieldMap has no "location_id" line (the primary venue property).');
  const venue = get(venueProp).split(';')[0].trim();
  if (!venue) throw new Error(`${who}: no venue selected.`);
  const ids = cfg.venueIdMap || {};
  const key = Object.keys(ids).find(k => k.trim().toLowerCase() === venue.toLowerCase());
  if (Object.keys(ids).length && !key) throw new Error(`${who}: venue "${venue}" is not in Settings venueIdMap (known: ${Object.keys(ids).join(', ')}). Nothing was created or cleared.`);
  base.location_id = key ? ids[key] : venue;

  // Additional information, built as readable text. Anything that is empty is simply left out.
  const pretty = v => (/^[A-Z0-9_]+$/.test(v) ? v.toLowerCase().split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : v); // ORGANIC_SEARCH -> Organic Search
  const others = get(cfg.additionalVenuesProperty).split(';').map(v => v.trim()).filter(Boolean).map(tidy);
  const activity = Object.entries(cfg.activityFields || {})
    .map(([label, prop]) => [label, pretty(get(prop))]).filter(([, v]) => v)
    .map(([label, v]) => `${label}: ${v}`);
  const blocks = [
    base.additional_information, // the couple's own words
    [get(cfg.partnerNameProperty) ? `Partner Name: ${get(cfg.partnerNameProperty)}` : '',
     others.length ? `Additional venues of interest: ${others.join(', ')}` : ''].filter(Boolean).join('\n'),
    activity.length ? ['Website activity', ...activity].join('\n') : '',
  ].filter(Boolean).join('\n\n');
  base.additional_information = blocks;

  for (const k of Object.keys(base)) if (base[k] === '' || base[k] == null) delete base[k];

  const todo = [['leadSourceId', cfg.leadSourceId], ['tripleseatEndpoint', cfg.tripleseatEndpoint]]
    .filter(([, v]) => isTodo(v)).map(([k]) => k);
  if (todo.length) throw new Error(`${who}: Settings still has TODO for ${todo.join(', ')}.`);

  out.push({ json: { contactId: c.id, who, venue, lead: base } });
}
return out;
