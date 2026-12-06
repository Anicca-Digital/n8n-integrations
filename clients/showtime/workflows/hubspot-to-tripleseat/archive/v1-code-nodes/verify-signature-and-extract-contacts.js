// Node: Verify HubSpot Signature And Extract Contacts (Code, run once for all items)
// HubSpot project-app webhooks cannot send a custom header, so the request is checked
// with HubSpot's v3 signature (HMAC SHA-256 of method + URL + raw body + timestamp).
// HubSpot batches events, so one request can hold several contacts.
// Output: one item per contact whose n8n_trigger changed to true. Anything else ends the run.
const crypto = require('crypto');
const cfg = $('Config').first().json.config;
const item = $input.first();
const headers = item.json.headers || {};

// Promise chain (not top-level await) so the repo validator's plain-JS syntax check passes.
return this.helpers.getBinaryDataBuffer(0, 'data').then(buf => {
  const raw = buf.toString('utf8');


  if (!cfg.skipSignatureCheck) {
    const secret = cfg.hubspotClientSecret;
    const url = cfg.webhookPublicUrl;
    if (String(secret).startsWith('TODO') || String(url).startsWith('TODO')) {
      throw new Error('Config: hubspotClientSecret and webhookPublicUrl must be set before the signature can be checked.');
    }
    const signature = headers['x-hubspot-signature-v3'];
    const timestamp = headers['x-hubspot-request-timestamp'];
    if (!signature || !timestamp) {
      throw new Error('Webhook rejected: HubSpot signature headers are missing.');
    }
    if (Math.abs(Date.now() - Number(timestamp)) > 5 * 60 * 1000) {
      throw new Error('Webhook rejected: HubSpot timestamp is older than 5 minutes.');
    }
    const expected = crypto.createHmac('sha256', secret).update('POST' + url + raw + timestamp).digest('base64');
    const a = Buffer.from(expected);
    const b = Buffer.from(String(signature));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new Error('Webhook rejected: HubSpot signature does not match.');
    }
  }

  let events;
  try {
    events = JSON.parse(raw);
  } catch (e) {
    throw new Error('Webhook body is not valid JSON: ' + e.message);
  }
  if (!Array.isArray(events)) events = [events];

  const ids = new Set();
  for (const ev of events) {
    if (
      /propertyChange$/.test(String(ev.subscriptionType)) &&
      ev.propertyName === cfg.triggerProperty &&
      String(ev.propertyValue) === 'true' &&
      ev.objectId
    ) {
      ids.add(String(ev.objectId));
    }
  }
  // No relevant event (for example n8n_trigger reset to false): return nothing, the run ends here.
  return [...ids].map(contactId => ({ json: { contactId } }));
});
