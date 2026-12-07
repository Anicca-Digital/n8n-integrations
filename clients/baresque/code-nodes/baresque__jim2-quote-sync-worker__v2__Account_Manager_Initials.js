// BAR001:Baresque | SUB | Sync Jim2 Quote to HubSpot Deal (v2) | node: Account Manager Initials
// Source of truth is the workflow JSON; keep this copy in step.
// The account manager's initials: the value passed in, else the cardCode of the quote's account manager card (e.g. CHEV.JACK).
const supplied = String($('Start').first().json['Account Manager'] ?? '').trim();
let accountManager = supplied;
if (!accountManager) {
  const raw = $input.first().json.data;   // card text from the helper; absent when no lookup was done
  if (typeof raw === 'string') {
    try { accountManager = String(JSON.parse(raw).data?.attributes?.cardCode ?? '').trim(); } catch (e) { accountManager = ''; }
  }
}
return [{ json: { accountManager } }];
