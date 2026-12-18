// Node: Build Lead Payloads (Code, run once for all items)
// FAN-OUT: one input item (a contact) becomes one item per selected venue.
// Everything after this node runs once per lead.
// Field names (first_name, location_id ...) are UNVERIFIED against the Tripleseat docs.
const cfg = $('Config').first().json.config;
const isTodo = v => String(v ?? '').startsWith('TODO');
const out = [];

const formatDate = v => {
  const s = String(v ?? '').trim();
  if (!s) return '';
  const d = /^\d{9,}$/.test(s) ? new Date(Number(s)) : new Date(s.slice(0, 10) + 'T00:00:00Z');
  if (isNaN(d)) throw new Error(`Cannot read the preferred wedding date "${s}".`);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return cfg.tripleseatDateFormat === 'YYYY-MM-DD' ? `${y}-${m}-${day}` : `${m}/${day}/${y}`;
};

for (const item of $input.all()) {
  const { contactId, properties: p } = item.json;
  const P = cfg.props;

  const venues = [...new Set(String(p[P.venues] ?? '').split(';').map(v => v.trim()).filter(Boolean))];
  if (!venues.length) throw new Error(`Contact ${contactId}: no venue selected.`);

  const referral = String(p[P.referral] ?? '').trim();
  let referralId = '';
  if (referral) {
    if (!(referral in cfg.referralSourceIds)) {
      throw new Error(`Contact ${contactId}: "How did you hear about us" value "${referral}" is not in referralSourceIds (Config node).`);
    }
    referralId = cfg.referralSourceIds[referral];
  }

  // Custom fields are not ready: both go into additional_information as text.
  const flexible = String(p[P.flexible] ?? '').trim();
  const notes = [
    String(p[P.vision] ?? '').trim(),
    flexible ? `Flexible wedding date: ${flexible === 'true' ? 'Yes' : 'No'}` : '',
    String(p[P.budget] ?? '').trim() ? `Estimated budget per person: ${String(p[P.budget]).trim()}` : '',
  ].filter(Boolean).join('\n\n');

  for (const venue of venues) {
    if (!(venue in cfg.venueLocationIds)) {
      throw new Error(`Contact ${contactId}: venue "${venue}" is not in venueLocationIds (Config node).`);
    }
    const locationId = cfg.venueLocationIds[venue];
    const warnings = [];
    for (const [name, v] of [['location_id', locationId], ['referral_source_id', referralId], ['lead source id', cfg.leadSourceId], ['Tripleseat endpoint', cfg.tripleseatEndpoint]]) {
      if (isTodo(v)) warnings.push(`${name} is still a TODO`);
    }
    if (warnings.length && !cfg.validateOnly) {
      throw new Error(`Contact ${contactId}, venue "${venue}": ${warnings.join('; ')}. Fill the Config node first.`);
    }

    const lead = {
      first_name: (cfg.testMode ? 'HSS test ' : '') + String(p.firstname).trim(),
      last_name: String(p.lastname).trim(),
      email_address: String(p.email).trim(),
      phone_number: String(p.phone).trim(),
      event_description: String(p[P.planning] ?? '').trim(),
      event_date: formatDate(p[P.date]),
      guest_count: String(p[P.guests] ?? '').trim(),
      additional_information: notes,
      location_id: locationId,
      referral_source_id: referralId,
      lead_source_id: cfg.leadSourceId,
    };
    const formBody = Object.entries(lead)
      .filter(([, v]) => v !== '' && v != null)
      .map(([k, v]) => `${encodeURIComponent(`lead[${k}]`)}=${encodeURIComponent(v)}`)
      .join('&');

    out.push({ json: { contactId, venue, locationId, lead, formBody, warnings } });
  }
}
return out;
