// Jim2 contact ids look like 25028-1: card number, then the contact number.
const id = String($('Start').first().json['Jim2 Contact Card ID'] ?? '').trim();
const parts = id.split('-');
const contactNumber = parts.pop();
const companyCardId = parts.join('-');
if (!/^\d+$/.test(contactNumber) || !/^\d+$/.test(companyCardId)) throw new Error('Jim2 Contact Card ID must look like 25028-1, got: ' + id);
return [{ json: { jim2ContactId: id, companyCardId: Number(companyCardId), contactNumber: Number(contactNumber) } }];