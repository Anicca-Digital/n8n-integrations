// Node: Verify Signature And Read Events (Code, run once for all items)
// 1. Checks HubSpot's v3 signature (project-app webhooks cannot send a custom header).
// 2. Keeps only events where n8n_trigger changed to true, one entry per contact.
// 3. Works out which HubSpot properties to read, from the Settings node, so Showtime
//    never keeps a second list.
// Output: ONE item { ids, properties } for the batch read, or nothing (the run ends).
const cfg = $('Settings').first().json;
const headers = $input.first().json.headers || {};
// HubSpot signs the exact URL it called. n8n gives it to us, so nothing to set up.
const webhookUrl = $input.first().json.webhookUrl;

const verifyAndRead = (raw) => {
  if (!cfg.skipSignatureCheck) {
    let crypto;
    try { crypto = require('crypto'); } catch (e) {
      throw new Error('This Code node cannot load "crypto". See the README section "Signature check".');
    }
    if (String(cfg.hubspotClientSecret).startsWith('TODO')) {
      throw new Error('Settings: hubspotClientSecret must be filled in.');
    }
    if (!webhookUrl) throw new Error('The webhook item has no webhookUrl, so the signature cannot be checked.');
    const signature = headers['x-hubspot-signature-v3'];
    const timestamp = headers['x-hubspot-request-timestamp'];
    if (!signature || !timestamp) throw new Error('Webhook rejected: HubSpot signature headers are missing.');
    if (Math.abs(Date.now() - Number(timestamp)) > 5 * 60 * 1000) throw new Error('Webhook rejected: timestamp is older than 5 minutes.');
    const expected = crypto.createHmac('sha256', cfg.hubspotClientSecret)
      .update('POST' + webhookUrl + raw + timestamp).digest('base64');
    const a = Buffer.from(expected), b = Buffer.from(String(signature));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error('Webhook rejected: HubSpot signature does not match.');
  }

  let events;
  try { events = JSON.parse(raw); } catch (e) { throw new Error('Webhook body is not valid JSON: ' + e.message); }
  if (!Array.isArray(events)) events = [events];
  const ids = [...new Set(events
    .filter(ev => ev.propertyName === 'n8n_trigger' && String(ev.propertyValue) === 'true' && ev.objectId)
    .map(ev => String(ev.objectId)))];
  if (!ids.length) return []; // e.g. n8n_trigger reset to false: nothing to do

  const properties = [...new Set([
    ...Object.values(cfg.leadFieldMap),
    cfg.venuesProperty, cfg.referralProperty, cfg.notesProperty, cfg.partnerNameProperty,
    ...Object.values(cfg.customFieldMap),
    ...String(cfg.propertiesToClear).split(',').map(s => s.trim()),
    'n8n_trigger', 'tripleseat_lead_id', 'tripleseat_sync_date', 'tripleseat_sync_status',
  ].filter(Boolean))];
  return [{ json: { ids, properties } }];
};

// Promise chain (not top-level await) so the repo validator's plain-JS syntax check passes.
return this.helpers.getBinaryDataBuffer(0, 'data').then(buf => verifyAndRead(buf.toString('utf8')));
