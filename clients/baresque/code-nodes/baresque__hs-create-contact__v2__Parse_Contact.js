// Read the Jim2 contact and build the HubSpot properties (only non-blank values).
const ids = $('Split Card and Contact Number').first().json;
const raw = $input.first().json.data;
const rec = (typeof raw === 'string' ? JSON.parse(raw) : raw).data ?? {};
const a = rec.attributes ?? {};
const details = Array.isArray(a.details) ? a.details : [];
const pick = (test) => { const d = details.find(x => test(String(x.type ?? '').toLowerCase())); return d ? String(d.value ?? '').trim() : ''; };
const email = pick(t => t.includes('email')).toLowerCase();
const phone = pick(t => t.includes('phone') && !t.includes('mobile'));
const mobile = pick(t => t.includes('mobile'));
const contactProps = {};
if (email) contactProps.email = email;
if (a.firstName) contactProps.firstname = a.firstName;
if (a.lastName) contactProps.lastname = a.lastName;
if (phone) contactProps.phone = phone;
if (mobile) contactProps.mobilephone = mobile;
const jim2Props = { jim2_id: ids.jim2ContactId, jim2_company_card_id: String(ids.companyCardId), jim2_contno: String(ids.contactNumber) };
return [{ json: { email, contactProps, jim2Props } }];