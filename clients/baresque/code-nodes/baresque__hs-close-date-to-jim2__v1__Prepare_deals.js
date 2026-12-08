// One item per deal to check. HubSpot close date -> calendar day in the portal time zone.
const cfg = $('Settings').first().json;
const res = $input.first().json;
const deals = res.results || [];
if ((res.total ?? deals.length) > cfg.maxDeals) {
  // More changed deals than one page. Keep going with this page; the rest are picked up by the next run only if still inside the window.
}
const day = (iso) => iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: cfg.portalTimeZone }) : '';
return deals
  .map(d => ({ json: {
    dealId: d.id,
    jim2QuoteId: String(d.properties.jim2_quote_id ?? '').trim(),
    hubspotDay: day(d.properties.closedate),
    warning: (res.total ?? 0) > cfg.maxDeals ? `HubSpot returned ${res.total} deals, only the first ${cfg.maxDeals} were checked` : ''
  } }))
  .filter(i => i.json.jim2QuoteId && i.json.hubspotDay);