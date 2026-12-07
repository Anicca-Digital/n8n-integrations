# Showtime: HubSpot wedding enquiry → Tripleseat leads

A wedding enquiry on the HubSpot form creates one lead per selected venue in Tripleseat. Showtime owns and maintains this flow. Rules for editors: `CLAUDE.md`. Open items: `BUILD_RECORDS.md`.

## How it works (left to right on the canvas, 10 nodes)
1. The enquiry form updates the contact and `n8n_trigger` becomes `true`. A HubSpot project-app webhook posts to **HubSpot Webhook**. n8n answers 200 straight away.
2. **Settings**: every value Showtime edits, in one table.
3. **Read Events** keeps only contacts whose `n8n_trigger` changed to `true` (the reset to `false` fires an event too and ends here). It also works out which properties to read from Settings.
4. **Get Contacts** reads all those contacts with one HubSpot batch call.
5. **Build Leads** checks each contact (required fields, a venue selected, half-synced guard) and builds one lead per ticked venue. Any problem stops the run with a plain message.
6. **Validate Only?** If on, the run stops here. Open this node's True output to see every lead.
7. **Create Tripleseat Lead** posts each lead. No automatic retry.
8. **Summarise Results** works out `synced`, `partial` or `failed` per contact and prepares one HubSpot batch update:
   - all created: first lead ID, date and status written, form properties cleared, `n8n_trigger` set to `false`
   - some or none created: status (and first lead ID) only. Nothing is cleared.
9. **Update HubSpot Contacts** writes it in one call.
10. **Finish** fails the run if any lead failed or the update failed, so the error workflow emails Showtime. The email names the venue that failed and the leads that already exist.

Cost: 1 execution per enquiry, plus 1 short one when n8n resets `n8n_trigger`.

## The Settings node
| Setting | Testing | Go-live |
|---|---|---|
| `validateOnly` | `true` first | `false` |
| `testMode` | `true` (leads named "HSS test") | `false` |

Also: `tripleseatEndpoint`, `tripleseatDateFormat`, `leadSourceId` (2), `leadFieldMap`, `venuesProperty`, `venueTripleseatField`, `referralProperty`, `referralTripleseatField`, `notesProperty`, `partnerNameProperty`, `customFieldsKey`, `customFieldMap`, `propertiesToClear`, `syncStatusValues`. Search for `TODO`.

## Add or remove a property (all in Settings)
| I want to | Do this |
|---|---|
| Read and send one more field | Add `"tripleseat_field": "hubspot_property"` to `leadFieldMap` |
| Fill a Tripleseat custom field | Add `"<custom field ID>": "hubspot_property"` to `customFieldMap` (Budget Range 198881, Flexible Wedding Date 198884 are set) |
| Clear a property after a sync | Add its name to `propertiesToClear` (comma separated). Remove it to keep it |
| Add a venue or referral source | Add the option in HubSpot (and Tripleseat). Nothing to change in n8n: the name is sent exactly as HubSpot stores it, in `venueTripleseatField` and `referralTripleseatField` |
| Add the partner's name | Put the HubSpot property name in `partnerNameProperty` |

The properties read from HubSpot are built from these automatically. `additional_information` is the partner's name followed by the couple's own words. Never clear: first name, last name, email, phone, email opt-in, the Tripleseat write-back properties, UTM properties.

## Import and setup order
1. Import `showtime__error-handler__v2.json`. Connect `Showtime SMTP`. In **Email Showtime** replace the two TODO addresses.
2. Import `showtime__hubspot-tripleseat-lead-sync__v2.json`. Workflow Settings → Error Workflow → the error handler.
3. Credentials, then open each credentialed node and confirm the "not connected" warning is gone:
   - **Get Contacts** and **Update HubSpot Contacts**: `HubSpot Service Key account` (type HubSpot Service Key, scopes `crm.objects.contacts.read` and `.write`)
   - **Create Tripleseat Lead**: `Query Auth account` (already created by Showtime)
4. Fill every `TODO` in **Settings** (the Tripleseat endpoint).
5. Copy the **HubSpot Webhook** Production URL into the HubSpot app's webhook settings. Publish. (The signature check reads the URL from the request itself, so there is no URL to put in Settings.)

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
1. Keep `validateOnly` on. On a test contact fill the required fields, a venue and the form fields. Set `n8n_trigger` to `true` (if already `true`: `false`, save, `true`).
2. In **Executions** open the run, then **Validate Only?** → True output: one item per venue with the full lead.
3. Then `validateOnly` off with `testMode` on: leads are named `HSS test <first name>` in live Tripleseat. Tell Sales to ignore and delete them afterwards.
4. Check the custom fields (budget, flexible date) on the test lead in Tripleseat.
5. Nothing arrives? Check that the HubSpot app is installed and that its webhook points at the Production URL (not the test URL), and that the workflow is published.

## When it fails
The alert email says what happened. n8n cannot resume a run.
- **FAILED (no lead created):** fix the cause, then on the contact set `n8n_trigger` to `false`, save, then `true`.
- **PARTIAL:** the email lists the leads that exist and the venue that failed. Create the failed venue's lead by hand in Tripleseat, then clear `tripleseat_sync_status` and set `n8n_trigger` to `false`. Do not re-trigger: that duplicates the existing leads. A contact left on `partial` is skipped with an email.
- **HubSpot update failed:** leads exist. Update the contact by hand (lead ID, status, clear the form, `n8n_trigger` = false). Do not re-trigger.
- Missing field or no venue: the message names it. One such contact stops the run; other contacts in the same HubSpot batch keep `n8n_trigger = true`, so toggle them as above.

## Cannot be verified from this repo
Nothing here has run on a live n8n instance. The Tripleseat Lead Form API field names, the `custom_fields` format, the date format, the JSON body and the lead ID field in its response are unverified. Run validate-only, then one test lead, and compare with the Tripleseat docs.
