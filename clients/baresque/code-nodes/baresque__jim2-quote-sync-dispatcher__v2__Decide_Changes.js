// BAR001:Baresque | TRIGGER | Sync Jim2 Quotes to HubSpot (v2) | node: Decide Changes
// Source of truth is the workflow JSON; keep this copy in step.
// Decide what to write to the HubSpot deal for this Jim2 quote. Writes nothing itself.
const q = $('Loop Over Quotes').item.json;
const s = $('Settings').first().json;
const res = $json;
const deal = (res.total ?? 0) >= 1 ? res.results[0] : null;
const norm = v => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const jim2Status = String(q.attributes?.Status ?? '');
const out = { dealId: null, props: {}, logStatus: 'NO_CHANGE', note: '' };

if (!deal) {
  out.logStatus = 'NO_DEAL';
  out.note = 'No HubSpot deal for this quote, nothing to update (Jim2 status ' + jim2Status + ')';
  out.hasProps = false;
  return { json: out };
}
out.dealId = deal.id;
const p = deal.properties || {};
const notes = [];

// 1. status text property
if (s.updateStatusProperty && p.jim2_quote_status !== jim2Status) {
  out.props.jim2_quote_status = jim2Status;
  out.logStatus = 'STATUS_COPIED';
  notes.push('status text ' + (p.jim2_quote_status || 'blank') + ' -> ' + jim2Status);
}

// 2. stage follows the Jim2 status
const target = s.stageMap[norm(jim2Status)];
const current = String(p.dealstage ?? '');
let why = '';
if (!target) why = 'Jim2 status "' + jim2Status + '" is not in stageMap';
else if (p.jim2_job_id) why = 'deal has a job, its stage belongs to the HubSpot workflow';
else if (s.terminalStageIds.includes(current)) why = 'deal is in a terminal stage (' + current + ')';
else if (current === String(target)) why = 'already in the right stage';
else {
  if (s.stageWriteMode === 'write') { out.props.dealstage = String(target); out.logStatus = 'STAGE_MOVED'; }
  else out.logStatus = 'STAGE_WOULD_MOVE';
  notes.push('stage ' + current + ' -> ' + target + ' (Jim2 ' + jim2Status + ')');
}
if (why) {
  if (out.logStatus === 'NO_CHANGE') out.logStatus = !target ? 'UNMAPPED_STATUS' : 'STAGE_UNCHANGED';
  notes.push('stage not moved: ' + why);
}
out.note = notes.join('; ');
out.hasProps = Object.keys(out.props).length > 0;
return { json: out };
