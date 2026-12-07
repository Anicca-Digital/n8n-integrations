// Reads the customer / from / ship card ids from the quote just fetched.
const rel = $('Get Jim2 Quote').first().json.return_json.data.relationships;
const customer_id = rel?.customer?.data?.id;
if (!customer_id) throw new Error('Jim2 quote has no customer card, cannot find or create the HubSpot company');
return [{
  customer_id,
  from_id: rel?.from?.data?.id ?? null,
  ship_id: rel?.ship?.data?.id ?? null
}];