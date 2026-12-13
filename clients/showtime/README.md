# Showtime: HubSpot wedding enquiry → Tripleseat leads

A wedding enquiry on the HubSpot form creates one lead in Tripleseat for the primary venue; other venues of interest and website activity go in Additional Information. Showtime owns and maintains this flow. Rules for editors: `CLAUDE.md`. Open items: `BUILD_RECORDS.md`.

## How it works (left to right on the canvas, 10 nodes)
1. The enquiry form updates the contact and `n8n_trigger` becomes `true`. A HubSpot project-app webhook posts to **HubSpot Webhook**. n8n answers 200 straight away.
2. **Settings**: every value Showtime edits, in one table.
3. **Read Events** keeps only contacts whose `n8n_trigger` changed to `true` (the reset to `false` fires an event too and ends here). It also works out which properties to read from Settings.
4. **Get Contacts** reads all those contacts with one HubSpot batch call. **Get Venue Labels** then reads the option labels of the other-venues checkbox, so Tripleseat shows venue names and not HubSpot internal values (if it fails, the raw values are tidied instead).
5. **Build Leads** checks each contact (required fields, a primary venue that is in `venueIdMap`) and builds ONE lead. The primary (single-choice) venue is the lead's location. Additional Information gets the couple's words, Partner Name, additional venues of interest and a Website activity block (page enquired from, first page seen, page views, sessions, original traffic source). Anything empty is left out. Any problem stops the run with a plain message.
6. **Create Tripleseat Lead** posts the lead. No automatic retry.
7. **Summarise Results** works out `synced` or `failed` per contact and prepares one HubSpot batch update:
   - lead created: lead ID, date and status written, form properties cleared, `n8n_trigger` set to `false`
   - not created: status `failed` only. Nothing is cleared.
8. **Update HubSpot Contacts** writes it in one call.
9. **Finish** fails the run if the lead failed or the update failed, so the error workflow emails Showtime. The email names the contact and Tripleseat's reason.

Cost: 1 execution per enquiry, plus 1 short one when n8n resets `n8n_trigger`.

## The Settings node
One table with every value Showtime edits. Search for `TODO`.

Also: `tripleseatEndpoint`, `tripleseatDateFormat`, `leadSourceId` (2), `leadFieldMap` (all field mappings: standard fields, `location_id` = the venue, `custom_<ID>` = custom fields), `venueIdMap`, `customFieldOptions`, `partnerNameProperty`, `propertiesToClear`, `syncStatusValues`. Search for `TODO`.

## Add or remove a property (all in Settings)
| I want to | Do this |
|---|---|
| Read and send one more field | Add `"tripleseat_field": "hubspot_property"` to `leadFieldMap` |
| Fill a Tripleseat custom field | Add `"custom_<custom field ID>": "hubspot_property"` to `leadFieldMap` (Budget Range `custom_198881`, Flexible Wedding Date `custom_198884` are set). Add dropdown options to `customFieldOptions` |
| Clear a property after a sync | Add its name to `propertiesToClear` (comma separated). Remove it to keep it |
| Add a venue | Add the option in HubSpot, then add `"Venue name": <location ID>` to `venueIdMap`. A referral source needs no change: it is sent as text |
| Add the partner's name | Put the HubSpot property name in `partnerNameProperty` |

The properties read from HubSpot are built from these automatically. `additional_information` is the partner's name followed by the couple's own words. The primary venue and additional venues properties are deliberately NOT cleared (Showtime's brochure automation reads them; Showtime clears the additional venues property in HubSpot itself once the brochure automation and this sync have run). `enquiry_conversion_page` is not cleared either. Never clear: first name, last name, email, phone, email opt-in, the Tripleseat write-back properties, UTM properties.

## Import and setup order
1. Import `showtime__error-handler__v2.json`. Connect `Showtime SMTP`. In **Email Showtime** replace the two TODO addresses.
2. Import `showtime__hubspot-tripleseat-lead-sync__v2.json`. Workflow Settings → Error Workflow → the error handler.
3. Credentials, then open each credentialed node and confirm the "not connected" warning is gone:
   - **Get Contacts** and **Update HubSpot Contacts**: `HubSpot Service Key account` (type HubSpot Service Key, scopes `crm.objects.contacts.read` and `.write`)
   - **Create Tripleseat Lead**: `Query Auth account` (already created by Showtime)
4. Check **Settings**: the endpoint (lead form ID and public key) and `partnerNameProperty` (`partners_name`).
5. Copy the **HubSpot Webhook** Production URL into the HubSpot app's webhook settings. Publish.

### Webhook security
The webhook has no authentication, because HubSpot project-app webhooks cannot send a secret header. This is safe enough for lead creation: the flow re-reads each contact from HubSpot and only acts when `n8n_trigger` is really `true` there, so a fake request for another contact is ignored. Keep the webhook URL private. If it leaks, change the `path` in the **HubSpot Webhook** node and in the HubSpot app.

## Build the HubSpot project-app webhook
Free on any HubSpot tier. The file schema is from memory and unverified: check it against HubSpot's current developer docs.
1. `npm install -g @hubspot/cli`, then `hs account auth` and `hs account use <name>`.
2. Create the properties first: `n8n_trigger` (single checkbox), `tripleseat_lead_id`, `tripleseat_sync_date`, `tripleseat_sync_status`. Make the form set `n8n_trigger` to `true` (hidden field default `true`, or a HubSpot workflow).
3. `hs project create` (empty project), `cd` into it. Add `src/app/app-hsmeta.json` (type `app`, `distribution: private`, static auth, scopes `crm.objects.contacts.read` and `.write`) and `src/app/webhooks/webhooks-hsmeta.json` (type `webhooks`, `targetUrl` = the n8n Production URL, subscription `object.propertyChange` on contact property `n8n_trigger`). Files contain only the JSON.
4. `hs project upload`, deploy in HubSpot (Development → Projects), install the app on the portal.
5. Copy the app's **Access token** into the HubSpot credential (the client secret is not needed).

## Testing
There is no test mode, so a test creates real leads in live Tripleseat.
1. Create a HubSpot contact you can delete afterwards, with a test email and the required fields, one venue and the form fields.
2. Publish the workflow, then set `n8n_trigger` to `true` on that contact (if already `true`: `false`, save, `true`).
3. In n8n **Executions** open the run. In Tripleseat find the lead and check the venue (primary venue as location), Additional Information (other venues and website activity), referral source, budget and flexible-date custom fields, and the notes.
4. Delete the test lead in Tripleseat and the test contact in HubSpot. Tell Sales first so they ignore it.
5. Nothing arrives? Check that the HubSpot app is installed, its webhook points at the Production URL (not the test URL), and the workflow is published.
6. To look at a lead without sending it, run **Build Leads** from the editor with pinned data and open its output.

## When it fails
The alert email says what happened. n8n cannot resume a run.
- **FAILED (no lead created):** fix the cause, then on the contact set `n8n_trigger` to `false`, save, then `true`.
- **HubSpot update failed:** the lead exists. Update the contact by hand (lead ID, status, clear the form, `n8n_trigger` = false). Do not re-trigger.
- Missing field or no venue: the message names it. One such contact stops the run; other contacts in the same HubSpot batch keep `n8n_trigger = true`, so toggle them as above.

## Cannot be verified from this repo
Nothing here has run on a live n8n instance. Field names, the JSON body, `custom_field_values_attributes` and the error format follow the Tripleseat Lead Form API page (checked 2026-12-07). Still unconfirmed: Tripleseat documents `location_id` as a number, so venue names may be rejected; map names to IDs in Settings `venueIdMap` (IDs from Tripleseat Sites API). The response's lead ID field is not documented; if absent, `tripleseat_lead_id` is left blank. Run one test lead with a throwaway contact, then delete it in Tripleseat.
