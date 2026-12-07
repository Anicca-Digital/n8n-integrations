// BAR001:Baresque | SUB | Quote Email to Deal and Contacts (v2) | node: Email Association Targets
// Source of truth is the workflow JSON; keep this copy in step.
// The one email record is linked to the deal, the company (if any) and every contact.
const ctx = $('Deal Context').first().json;
const contactIds = $('Collect Contact IDs').first().json.contactIds || [];
const out = [{ json: { toType: 'deals', toId: ctx.dealId } }];
if (ctx.companyId) out.push({ json: { toType: 'companies', toId: ctx.companyId } });
for (const id of contactIds) out.push({ json: { toType: 'contacts', toId: id } });
return out;
