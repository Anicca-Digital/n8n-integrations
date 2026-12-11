// HubSpot contact -> BC contact. Compares each changed contact with its BC contact and returns one
// item per BC contact that needs an update, with ONLY the differing fields. HubSpot wins.
// The BC name is the HubSpot first name + last name. Blank HubSpot values are never sent.
const cfg = $('Settings').first().json;
const map = $('Fields To Sync').first().json;   // BC Contact_Card field -> HubSpot contact property (one row per property)
const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);
const countries = asObj(cfg.countryMap);    // 'australia' -> 'AU'
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const toCode = (v) => { const s = norm(v); return /^[A-Za-z]{2}$/.test(s) ? s.toUpperCase() : (countries[s.toLowerCase()] || ''); };
const batches = $('Build BC Read Batches').all();

return $input.all().flatMap((item, i) => {
  const bc = {};
  for (const c of item.json.value || []) bc[norm(c.No)] = c;
  const out = [];
  for (const rec of batches[i].json.records) {
    const cur = bc[rec.number];
    if (!cur) continue;                                          // not in BC: never created here
    const wanted = { ...Object.fromEntries(Object.entries(map).map(([bcField, hsProp]) => [bcField, norm(rec.properties[hsProp])])) };
    // The BC name is the HubSpot first name + last name (properties named in Settings; empty = skip names).
    wanted.Name = [rec.properties[cfg.nameFirstProperty], rec.properties[cfg.nameLastProperty]].map(norm).filter(Boolean).join(' ');
    const body = {};
    for (const [bcField, value] of Object.entries(wanted)) {
      if (!value) continue;                                      // blank in HubSpot: never clears BC
      if (bcField === 'Country_Region_Code') {                   // HubSpot holds a name (Australia), BC a code (AU)
        const code = toCode(value);
        if (code && code !== norm(cur[bcField]).toUpperCase()) body[bcField] = code;
        continue;
      }
      const same = bcField === 'E_Mail' ? value.toLowerCase() === norm(cur[bcField]).toLowerCase() : value === norm(cur[bcField]);
      if (!same) body[bcField] = value;
    }
    if (Object.keys(body).length) out.push({ json: { number: rec.number, body } });
  }
  return out;
});
