// BAR001:Baresque | SUB | Quote Email to Deal and Contacts (v2) | node: Collect Contact IDs
// Source of truth is the workflow JSON; keep this copy in step.
const ids = $input.all().map(i => i.json.contactId).filter(Boolean);
return [{ json: { contactIds: [...new Set(ids)] } }];
