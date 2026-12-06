// Node: Build Alert Email (Error workflow, Code, run once for all items)
// Guard every field: execution and workflow can be absent for trigger-time errors.
const TO_EMAIL = 'TODO_SHOWTIME_ALERT_EMAIL'; // TODO (W18): address from Showtime
const FROM_EMAIL = 'TODO_SENDER_EMAIL'; // must equal the SMTP account's address

const e = $json.execution || {};
const w = $json.workflow || {};
const message = (e.error && e.error.message) || 'Unknown error';
const lines = [
  `Workflow: ${w.name || 'unknown'}`,
  `Failed at node: ${e.lastNodeExecuted || 'unknown'}`,
  '',
  message,
  '',
  `Execution: ${e.url || 'n/a'}`,
  '',
  'How to retry a contact: in HubSpot set n8n_trigger to false, save, then set it to true. ' +
    'If the message says leads were created, check Tripleseat first so nothing is created twice.',
];
return [{ json: {
  toEmail: TO_EMAIL,
  fromEmail: FROM_EMAIL,
  subject: `[Showtime] HubSpot to Tripleseat lead sync failed: ${w.name || 'workflow'}`,
  bodyText: lines.join('\n'),
} }];
