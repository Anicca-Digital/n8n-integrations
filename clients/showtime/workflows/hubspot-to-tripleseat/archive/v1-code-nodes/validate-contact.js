// Node: Validate Contact (Code, run once for each item)
// Stops the run (error path) if a required Tripleseat field is missing, or if an earlier
// run left this contact half-synced. Nothing is created and nothing is cleared.
const cfg = $('Config').first().json.config;
const p = $json.properties || {};
const id = $json.id;

const missing = cfg.requiredProperties.filter(k => !String(p[k] ?? '').trim());
if (missing.length) {
  throw new Error(`Contact ${id}: missing required Tripleseat field(s): ${missing.join(', ')}. Nothing was created or cleared.`);
}

const status = String(p[cfg.writeBack.status] ?? '').trim();
if (status === cfg.syncStatus.partial) {
  throw new Error(
    `Contact ${id}: a previous run created only some leads (tripleseat_sync_status = "${status}"). ` +
    `Delete or review those leads in Tripleseat, clear tripleseat_sync_status on the contact, then retry. ` +
    `Skipped to avoid duplicate leads.`
  );
}

return { json: { contactId: id, properties: p } };
