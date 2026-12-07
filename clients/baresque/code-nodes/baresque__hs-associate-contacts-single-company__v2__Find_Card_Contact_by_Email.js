// Find the Jim2 contact on this card whose email equals the quote's To address.
const want = String($('Start').first().json.contact_email ?? '').trim().toLowerCase();
const raw = $input.first().json.data;
const list = (typeof raw === 'string' ? JSON.parse(raw) : raw).data ?? [];
const cardId = String($('Start').first().json.jim2_id ?? '').trim();
if (!want) return [{ json: { matched: false } }];
for (const c of list) {
  const a = c.attributes ?? {};
  const details = Array.isArray(a.details) ? a.details : [];
  const pick = (test) => { const d = details.find(x => test(String(x.type ?? '').toLowerCase())); return d ? String(d.value ?? '').trim() : ''; };
  const email = pick(t => t.includes('email')).toLowerCase();
  if (email && email === want) {
    const id = String(c.id ?? '');
    const contactProps = { email };
    if (a.firstName) contactProps.firstname = a.firstName;
    if (a.lastName) contactProps.lastname = a.lastName;
    const phone = pick(t => t.includes('phone') && !t.includes('mobile')); if (phone) contactProps.phone = phone;
    const mobile = pick(t => t.includes('mobile')); if (mobile) contactProps.mobilephone = mobile;
    const jim2Props = { jim2_id: id, jim2_company_card_id: cardId, jim2_contno: id.split('-').pop() };
    return [{ json: { matched: true, contactProps, jim2Props } }];
  }
}
return [{ json: { matched: false } }];