// Read the Jim2 card text and build the HubSpot properties.
const raw = $input.first().json.data;
const card = (typeof raw === 'string' ? JSON.parse(raw) : raw).data;
const a = card?.attributes ?? {};
const addr = a.address ?? {};
const cardNo = String(a.cardNo ?? card?.id ?? '');
const updateProps = { jim2_id: cardNo };                 // only set what Jim2 actually has, never blank a HubSpot value
if (a.name) updateProps.legal_company_name = a.name;
if (a.aBN) updateProps.abn = a.aBN;
const createProps = { name: a.name || ('Jim2 card ' + cardNo) };
if (addr.suburb) createProps.city = addr.suburb;
if (addr.country) createProps.country = addr.country;
if (addr.postCode) createProps.zip = addr.postCode;
if (addr.state) createProps.state = addr.state;
if (addr.streetAddress) createProps.address = addr.streetAddress;
return [{ json: { cardNo, name: a.name ?? '', abn: a.aBN ?? '', updateProps, createProps } }];