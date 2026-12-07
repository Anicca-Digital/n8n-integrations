// Node: Build Leads (Code, run once for all items)
// FAN-OUT: one contact becomes one lead per ticked venue. Everything after this node
// runs once per lead until Summarise Results.
// Stops the whole run with a clear message on the first problem (missing field, unknown
// venue, half-synced contact). Contacts in the same HubSpot batch keep n8n_trigger = true.
// Tripleseat field names and the custom field format are UNVERIFIED: check in validate-only mode.
const cfg = $('Settings').first().json;
const isTodo = v => String(v ?? '').startsWith('TODO');
const out = [];

const formatDate = v => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  const d = /^\d{9,}$/.test(s) ? new Date(Number(s)) : new Date(s.slice(0, 10) + 'T00:00:00Z');
  if (isNaN(d)) throw new Error(`Cannot read the date "${s}".`);
  const y = d.getUTCFullYear(), m = String(d.getUTCMonth() + 1).padStart(2, '0'), day = String(d.getUTCDate()).padStart(2, '0');
  return cfg.tripleseatDateFormat === 'YYYY-MM-DD' ? `${y}-${m}-${day}` : `${m}/${day}/${y}`;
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

  // Lead fields from the Settings map (Tripleseat field -> HubSpot property)
  const base = {};
  for (const [tsField, hsProp] of Object.entries(cfg.leadFieldMap)) {
    base[tsField] = tsField === 'event_date' ? formatDate(p[hsProp]) : get(hsProp);
  }
  const missing = ['first_name', 'last_name', 'email_address', 'phone_number'].filter(f => !base[f]);
  if (missing.length) throw new Error(`${who}: missing required Tripleseat field(s): ${missing.join(', ')}. Nothing was created or cleared.`);
  if (cfg.testMode) base.first_name = 'HSS test ' + base.first_name;

  // Referral source
  const referral = get(cfg.referralProperty);
  if (referral) {
    if (!(referral in cfg.referralSourceIds)) throw new Error(`${who}: "How did you hear" value "${referral}" is not in referralSourceIds (Settings).`);
    base.referral_source_id = cfg.referralSourceIds[referral];
  }
  base.lead_source_id = cfg.leadSourceId;

  // Custom fields (Tripleseat custom field ID -> value). Yes/No for HubSpot checkboxes.
  const custom = {};
  for (const [id, hsProp] of Object.entries(cfg.customFieldMap)) {
    const v = yesNo(get(hsProp));
    if (v) custom[id] = v;
  }
  if (Object.keys(custom).length) base[cfg.customFieldsKey] = custom;

  // Additional information: partner name first, then the couple's own words.
  const notes = [
    get(cfg.partnerNameProperty) ? `Partner's name: ${get(cfg.partnerNameProperty)}` : '',
    get(cfg.notesProperty),
  ].filter(Boolean).join('\n\n');
  if (notes) base.additional_information = notes;

  const venues = [...new Set(get(cfg.venuesProperty).split(';').map(v => v.trim()).filter(Boolean))];
  if (!venues.length) throw new Error(`${who}: no venue selected.`);

  for (const venue of venues) {
    if (!(venue in cfg.venueLocationIds)) throw new Error(`${who}: venue "${venue}" is not in venueLocationIds (Settings).`);
    const lead = { ...base, location_id: cfg.venueLocationIds[venue] };
    for (const k of Object.keys(lead)) if (lead[k] === '' || lead[k] == null) delete lead[k];

    const todo = [['location_id', lead.location_id], ['referral_source_id', lead.referral_source_id], ['leadSourceId', cfg.leadSourceId], ['tripleseatEndpoint', cfg.tripleseatEndpoint]]
      .filter(([, v]) => isTodo(v)).map(([k]) => k);
    if (todo.length && !cfg.validateOnly) throw new Error(`${who}, venue "${venue}": Settings still has TODO for ${todo.join(', ')}.`);

    out.push({ json: { contactId: c.id, who, venue, lead, todo } });
  }
}
return out;
