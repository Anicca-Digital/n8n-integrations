// BAR001:Baresque | TRIGGER | Quote Email from HubSpot Inbox (v2) | node: Get Thread IDs
// Source of truth is the workflow JSON; keep this copy in step.
// HubSpot sends an array of events (sometimes an object). Keep only new-message events for our portal,
// pull out the thread id and drop duplicates, so each thread is processed once per call.
const s = $input.first().json;
let body = s.body;
if (body && !Array.isArray(body)) body = [body];
const ids = new Set();
for (const ev of (body || [])) {
  if (!ev || ev.subscriptionType !== s.subscriptionType) continue;
  if (s.enforcePortalCheck && String(ev.portalId) !== String(s.expectedPortalId)) continue;
  const id = String(ev.objectId ?? '').trim();
  if (/^\d+$/.test(id)) ids.add(id);
}
return [...ids].map(threadId => ({ json: { threadId } }));
