// BAR001:Baresque | SUB | Quote Email to Deal and Contacts (v2) | node: Settings
// Source of truth is the workflow JSON; keep this copy in step.
// All environment-specific values live here.
return [{ json: {
  accountManagerInitials: '',             // blank = n8n does not set the account manager (the live flow hardcoded CHEV.JACK)
  dealPipelineId: '805555820',            // HubSpot Sales Pipeline
  dealStageId: '1185288085',              // stage for a deal created from an email (Prospect). The nightly sync moves it to the stage matching the Jim2 status.
  internalDomains: ['@baresque.com.au'],  // addresses ending in these are the Baresque team, never a contact
  quoteRegex: 'Q#(\\d+)',                 // quote number in the email subject, e.g. Q#278520
  jobRegex: 'J#(\\d+)',                   // job number in the email subject, e.g. J#144958
  emailSubjectSuffix: ' ** SAVED TO DEAL **' // appended to the subject of the logged email. Same as the live flow. Set to '' to leave the subject untouched.
} }];
