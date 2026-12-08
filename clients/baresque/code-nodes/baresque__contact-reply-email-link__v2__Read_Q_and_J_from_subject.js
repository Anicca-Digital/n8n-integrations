// Quote (Q#123) and job (J#123) numbers from the subject of the contact's latest email.
const email = $input.item.json.results?.[0];
if (!email) return { json: { contactId: $('Loop Over Contacts').item.json.contactId, emailId: '', quoteNumber: '', jobNumber: '' } };
const subject = String(email.properties?.hs_email_subject ?? '');
return { json: {
  contactId: $('Loop Over Contacts').item.json.contactId,
  emailId: String(email.id),
  quoteNumber: subject.match(/Q#(\d+)/)?.[1] ?? '',
  jobNumber: subject.match(/J#(\d+)/)?.[1] ?? ''
} };