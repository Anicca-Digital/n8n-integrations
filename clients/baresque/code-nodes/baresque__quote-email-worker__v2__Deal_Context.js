// BAR001:Baresque | SUB | Quote Email to Deal and Contacts (v2) | node: Deal Context
// Source of truth is the workflow JSON; keep this copy in step.
return [{ json: { dealId: $('Deal Found').first().json.dealId, companyId: $input.first().json.results?.[0]?.toObjectId ?? null } }];
