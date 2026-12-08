// HubSpot sends an array of events. One contact id per distinct, numeric objectId.
const body = $input.first().json.body;
const events = Array.isArray(body) ? body : [];
const ids = [...new Set(events.map(e => String(e.objectId ?? '').trim()).filter(id => /^\d+$/.test(id)))];
return ids.map(contactId => ({ json: { contactId } }));