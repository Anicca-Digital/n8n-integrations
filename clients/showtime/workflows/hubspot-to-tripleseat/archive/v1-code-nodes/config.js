// Node: Config (Code, run once for all items)
// All environment-specific values live here. Showtime edits this node to add a venue,
// a referral source or a lead source. The webhook item (and its raw body) passes through
// unchanged; the config is added under `config`.
//
// Search for TODO before go-live. The flow fails loudly (outside validate-only mode)
// if a TODO is still in a value it needs.

const CONFIG = {
  // ---- Safety switches ---------------------------------------------------------
  // true  = run everything except the Tripleseat POST and the HubSpot write-back.
  //         Output shows the exact lead payloads. Set to false only after mapping is checked.
  validateOnly: true,
  // true  = first name is prefixed "HSS test" so Sales can ignore and delete the lead (W31).
  //         MUST be false at go-live.
  testMode: true,
  // true  = skip the HubSpot signature check (only for pinned-data testing in the editor).
  //         MUST be false in production.
  skipSignatureCheck: false,

  // ---- HubSpot webhook (project app) --------------------------------------------
  // Exact production URL of the Webhook node, as registered in the HubSpot project app.
  webhookPublicUrl: 'TODO_N8N_PRODUCTION_WEBHOOK_URL',
  // Client secret of the HubSpot project app. Paste it in the n8n editor only.
  // Never commit it; blank it before exporting this workflow.
  hubspotClientSecret: 'TODO_HUBSPOT_APP_CLIENT_SECRET',
  // The webhook subscription this flow acts on.
  triggerProperty: 'n8n_trigger',

  // ---- Tripleseat Lead Form API (UNVERIFIED, TODO: confirm against the Tripleseat docs) --
  tripleseatEndpoint: 'TODO_TRIPLESEAT_LEAD_FORM_ENDPOINT',
  // Date format Tripleseat expects for event_date: 'MM/DD/YYYY' or 'YYYY-MM-DD'. TODO: confirm.
  tripleseatDateFormat: 'MM/DD/YYYY',
  // The web lead source, always the same. TODO: ID from Showtime.
  leadSourceId: 'TODO_WEB_LEAD_SOURCE_ID',

  // ---- Lookup: venue (HubSpot stored value) -> Tripleseat location_id ------------
  // Keys must match what HubSpot STORES for the checkbox option (check the property's
  // internal option values, they can differ from the labels). TODO: IDs from Peter Lynch.
  venueLocationIds: {
    'Abbotsford Convent': 'TODO_LOCATION_ID',
    'Aerial': 'TODO_LOCATION_ID',
    'Cargo Hall': 'TODO_LOCATION_ID',
    'Melbourne Town Hall': 'TODO_LOCATION_ID',
    'Showtime Events Centre': 'TODO_LOCATION_ID',
  },

  // ---- Lookup: "How did you hear about us" -> Tripleseat referral_source_id ------
  // TODO: IDs from Peter Lynch. A blank answer is allowed (nothing sent).
  referralSourceIds: {
    'Attended Event': 'TODO_REFERRAL_SOURCE_ID',
    'Attended an Expo': 'TODO_REFERRAL_SOURCE_ID',
    'Influencer Activity': 'TODO_REFERRAL_SOURCE_ID',
    'Repeat Client': 'TODO_REFERRAL_SOURCE_ID',
    'Social Media': 'TODO_REFERRAL_SOURCE_ID',
    'Word of Mouth': 'TODO_REFERRAL_SOURCE_ID',
    'Youtube': 'TODO_REFERRAL_SOURCE_ID',
  },

  // ---- HubSpot contact property names --------------------------------------------
  contactProperties: [
    'firstname', 'lastname', 'email', 'phone',
    'n8n_trigger',
    'wedding_enquiry_form__what_are_you_planning',
    'wedding_enquiry_form__which_venues_are_you_interested_in',
    'wedding_enquiry_form__what_is_your_preferred_wedding_date',
    'wedding_enquiry_form__were_flexible_with_our_wedding_date',
    'wedding_enquiry_form__how_many_guests_are_you_expecting',
    'wedding_enquiry_form__what_is_your_estimated_budget_per_person',
    'wedding_enquiry_form__tell_us_a_little_about_yourselves_and_your_wedding_vision',
    'wedding_enquiry_form__how_did_you_hear_about_us',
    'tripleseat_lead_id', 'tripleseat_sync_date', 'tripleseat_sync_status',
  ],
  requiredProperties: ['firstname', 'lastname', 'email', 'phone'],
  props: {
    planning: 'wedding_enquiry_form__what_are_you_planning',
    venues: 'wedding_enquiry_form__which_venues_are_you_interested_in',
    date: 'wedding_enquiry_form__what_is_your_preferred_wedding_date',
    flexible: 'wedding_enquiry_form__were_flexible_with_our_wedding_date',
    guests: 'wedding_enquiry_form__how_many_guests_are_you_expecting',
    budget: 'wedding_enquiry_form__what_is_your_estimated_budget_per_person',
    vision: 'wedding_enquiry_form__tell_us_a_little_about_yourselves_and_your_wedding_vision',
    referral: 'wedding_enquiry_form__how_did_you_hear_about_us',
  },
  // Cleared (set to "") on the contact after every lead was created.
  propertiesToClear: [
    'wedding_enquiry_form__what_are_you_planning',
    'wedding_enquiry_form__which_venues_are_you_interested_in',
    'wedding_enquiry_form__what_is_your_preferred_wedding_date',
    'wedding_enquiry_form__were_flexible_with_our_wedding_date',
    'wedding_enquiry_form__how_many_guests_are_you_expecting',
    'wedding_enquiry_form__what_is_your_estimated_budget_per_person',
    'wedding_enquiry_form__tell_us_a_little_about_yourselves_and_your_wedding_vision',
    'wedding_enquiry_form__how_did_you_hear_about_us',
  ],

  // ---- Write-back properties (created by Anicca) ---------------------------------
  writeBack: {
    leadId: 'tripleseat_lead_id',
    syncDate: 'tripleseat_sync_date',
    status: 'tripleseat_sync_status',
  },
  // TODO (W19): confirm the status values and add them to the HubSpot property.
  syncStatus: { synced: 'synced', partial: 'partial', failed: 'failed' },
  // 'datetime' sends a full ISO timestamp; 'date' sends YYYY-MM-DD (use if the property is a date type).
  syncDateType: 'datetime',
};

return $input.all().map(i => ({ json: { ...i.json, config: CONFIG }, binary: i.binary }));
