// Joins the changed BC Person contacts (standard API list) with the contact card data (segment, sub segment,
// the customer a contact belongs to), then groups them into batches of 100 - the HubSpot search limit.
// No changed contacts = no output, so the run ends here.
const norm = (v) => (v === null || v === undefined ? '' : String(v).trim());
const card = {};
for (const page of $('Read BC Contact Card').all()) {
  for (const c of page.json.value || []) card[norm(c.No)] = c;
}
const contacts = $('List Changed BC Contacts').all()
  .flatMap((i) => i.json.value || [])
  .filter((c) => norm(c.number))
  .map((c) => {
    const extra = card[norm(c.number)] || {};
    return {                                   // same field names as the BC contact card page
      No: norm(c.number),
      Name: c.displayName,
      E_Mail: c.email,
      Phone_No: c.phoneNumber,
      Mobile_Phone_No: c.mobilePhoneNumber,
      Segment: extra.Segment,
      Sub_Segment: extra.Sub_Segment,
      IntegrationCustomerNo: extra.IntegrationCustomerNo,
    };
  });
const out = [];
for (let i = 0; i < contacts.length; i += 100) {
  const batch = contacts.slice(i, i + 100);
  out.push({ json: { numbers: batch.map((c) => c.No), contacts: batch } });
}
return out;
