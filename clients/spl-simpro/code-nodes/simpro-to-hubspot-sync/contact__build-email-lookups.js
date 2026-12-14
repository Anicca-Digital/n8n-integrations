// Node: Build Email Lookups   ([SPL] Simpro -> HubSpot Contacts Sync)
// HubSpot keeps ONE contact per email. Which of these emails already belong to a HubSpot contact, and to which
// Simpro contact? One batch read per 100 emails, by the email address. A contact is only ever written
// to a HubSpot contact that is free or already its own (see Collect Records).
const cfg = $('Build Sync Window').first().json;
const { records } = $('Fetched Records').first().json;
const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
const emails = [...new Set(records.map(r => String(r.Email ?? '').trim().toLowerCase()).filter(Boolean))];
// With no email to check, still send one harmless lookup so the flow carries on to Collect Records.
if (emails.length === 0) emails.push('no-email-to-check@invalid.invalid');

return chunk(emails, cfg.hubspotBatchSize).map((part, n) => ({
  json: {
    url: cfg.objectUrl + '/batch/read',
    body: { idProperty: 'email', properties: ['email', cfg.idProperty], inputs: part.map(id => ({ id })) },
    meta: { kind: 'emailLookup', batch: n + 1, count: part.length },
  },
}));
