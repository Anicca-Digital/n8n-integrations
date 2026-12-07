// BAR001:Baresque | TRIGGER | Quote Email from HubSpot Inbox (v2) | node: Settings
// Source of truth is the workflow JSON; keep this copy in step.
// Values for this trigger. The incoming HubSpot body is passed along with them.
const incoming = $input.first()?.json ?? {};
return [{ json: {
  subscriptionType: 'conversation.newMessage',  // only this HubSpot event is processed, anything else is ignored
  expectedPortalId: '21306972',                 // Baresque HubSpot portal
  enforcePortalCheck: false,                    // set true once a real event has shown portalId 21306972 in the Webhook output
  body: incoming.body ?? null                   // the events HubSpot sent
} }];
