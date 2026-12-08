// Compare the HubSpot day with the Jim2 Required date (DateReq).
const cur = $('Loop Over Deals').item.json;
const attrs = $input.item.json.return_json?.data?.attributes ?? {};
const jim2Raw = attrs.DateReq ?? null;
const jim2Day = jim2Raw ? String(jim2Raw).slice(0, 10) : '';
return { json: {
  dealId: cur.dealId,
  jim2QuoteId: cur.jim2QuoteId,
  hubspotDay: cur.hubspotDay,
  jim2Day,
  needsUpdate: cur.hubspotDay !== jim2Day
} };