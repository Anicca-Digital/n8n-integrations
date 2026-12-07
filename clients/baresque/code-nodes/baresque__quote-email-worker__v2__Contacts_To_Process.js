// BAR001:Baresque | SUB | Quote Email to Deal and Contacts (v2) | node: Contacts To Process
// Source of truth is the workflow JSON; keep this copy in step.
// One item per external To address. No address: one item that skips the contact steps.
const emails = $('Parse Email').first().json.toEmails || [];
if (!emails.length) return [{ json: { skip: true, email: '' } }];
return emails.map(email => ({ json: { skip: false, email } }));
