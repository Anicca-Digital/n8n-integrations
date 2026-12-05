// Picks the domain for each company that still needs one, then groups the updates in batches of 100.
//  1. The most common NON-free email domain among the company's associated contacts.
//  2. Otherwise the domain of the company's own email field, if it is known and not a free email.
//  3. Otherwise nothing is written.
const cfg = $('Settings').first().json;
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const free = new Set(String(cfg.freeEmailDomains || '').split(/[\s,;]+/).map((d) => d.trim().toLowerCase()).filter(Boolean));
const domainOf = (email) => {
  const m = norm(email).toLowerCase().match(/^[^\s@]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/);
  return m ? m[1] : '';
};
const useful = (email) => { const d = domainOf(email); return d && !free.has(d) ? d : ''; };

const emailById = {};                                       // contact id -> email
for (const item of $input.all()) for (const r of item.json.results || []) emailById[String(r.id)] = r.properties && r.properties.email;
const contactsOf = {};                                      // company id -> its contact ids
for (const item of $('Read Company Contacts').all()) {
  for (const row of item.json.results || []) contactsOf[String(row.from.id)] = (row.to || []).slice(0, Number(cfg.maxContactsPerCompany) || 10).map((t) => String(t.toObjectId));
}

const updates = [];
for (const page of $('Read All Companies').all()) {
  for (const c of page.json.results || []) {
    if (!cfg.overwriteExistingDomain && norm(c.properties.domain)) continue;
    const counts = {};
    for (const id of contactsOf[String(c.id)] || []) { const d = useful(emailById[id]); if (d) counts[d] = (counts[d] || 0) + 1; }
    let domain = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    domain = domain ? domain[0] : useful(c.properties.email);   // fall back to the company's own email field
    if (domain && domain !== norm(c.properties.domain).toLowerCase()) updates.push({ id: c.id, properties: { domain } });
  }
}
const out = [];
for (let i = 0; i < updates.length; i += 100) out.push({ json: { inputs: updates.slice(i, i + 100) } });
return out;
