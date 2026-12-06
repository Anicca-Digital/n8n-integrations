# Showtime: HubSpot wedding enquiry → Tripleseat leads

A wedding enquiry on the HubSpot form creates one lead per selected venue in Tripleseat. Showtime owns and maintains this flow. Version 2 has **no Code nodes**: everything is edited in the n8n screens. Rules for editors: `CLAUDE.md`. Open items: `BUILD_RECORDS.md`.

## How it works (left to right on the canvas)
1. The enquiry form updates the contact and `n8n_trigger` becomes `true`.
2. A HubSpot project-app webhook on `n8n_trigger` posts to **HubSpot Webhook**. n8n answers 200 straight away.
3. **Read Raw Body → Settings → Sign Request → Signature Valid?** check HubSpot's signature. A bad one stops with **Reject: Bad Signature**.
4. **Split Events → Only n8n_trigger Set To True → One Item Per Contact** keep one item per contact whose trigger changed to true. The reset to `false` fires an event too and ends here.
5. **Next Contact** takes one contact at a time. **Get HubSpot Contact** reads it.
6. Checks, each with a clear stop message: **Still Triggered?** (late or duplicate event, skipped), **Required Fields Present?** (first name, last name, email, phone, a venue), **Not Half-Synced?** (blocks a contact left `partial`).
7. **List Venues → Split Venues** make one item per venue. **Lead Fields** builds the lead. **Lookups Mapped?** stops if a venue or referral value is not in the Settings tables.
8. **Validate Only Mode?** If on, it ends at **Validate Only: Review Leads**. Nothing is sent.
9. **Settings Filled In?** stops if a `TODO` is left. **Create Tripleseat Lead** posts each lead, with no automatic retry.
10. **Read Lead Result → Combine Venue Results → Work Out Outcome** give `synced`, `partial` or `failed` per contact.
11. All created: **Update HubSpot: Synced** writes the first lead ID, date and status, clears the form properties and sets `n8n_trigger` to `false`.
    Some or none created: **Update HubSpot: Needs Review** writes the status only, then **Stop: Some Or All Leads Failed** fails the run so the error workflow emails Showtime. Nothing is cleared.

Cost: 1 execution per enquiry, plus 1 short one when n8n resets `n8n_trigger`.

## The Settings node (one place for everything Showtime edits)
| Setting | Testing | Go-live |
|---|---|---|
| `validateOnly` | `true` first | `false` |
| `testMode` | `true` (leads named "HSS test") | `false` |
| `skipSignatureCheck` | `false` (`true` only to test with pinned data) | `false` |

Also in Settings: `webhookPublicUrl`, `hubspotClientSecret`, `tripleseatEndpoint`, `tripleseatDateFormat`, `leadSourceId`, `contactProperties`, `venueLocationIds`, `referralSourceIds`. Search for `TODO`.

## Add or remove a property
| I want to | Do this |
|---|---|
| Read one more HubSpot property | Add its internal name to `contactProperties` in **Settings** |
| Send it to Tripleseat | In **Lead Fields** add a row named `lead.<tripleseat_field>` with the value. Delete the row to stop sending it |
| Clear it after a successful sync | In **Update HubSpot: Synced** add or delete a line `"property_name": ""` in the JSON body (keep commas right) |
| Add a venue | Add the checkbox option in HubSpot, then a line `"Venue Name": "<location_id>"` in `venueLocationIds` |
| Add a referral source | Same, in `referralSourceIds` |
| Change the lead source | `leadSourceId` in **Settings** |

Never clear: first name, last name, email, phone, email opt-in, the Tripleseat write-back properties, UTM properties.

## Import and setup order
1. Import `showtime__error-handler__v2.json`. Connect `Showtime SMTP`. In **Build Alert Email** replace the two TODO addresses.
2. Import `showtime__hubspot-tripleseat-lead-sync__v2.json`. Settings (workflow) → Error Workflow → the error handler.
3. Create the credentials, then open every credentialed node and confirm the "not connected" warning is gone:
   - `Showtime HubSpot App Token` (HubSpot, `crm.objects.contacts.read` and `.write`)
   - `Showtime Tripleseat Lead Form Key` (Query Auth, parameter name from the Tripleseat docs)
   - `Showtime SMTP`
4. Fill every `TODO` in **Settings**. Paste the HubSpot client secret there in the editor only.
5. Copy the **HubSpot Webhook** Production URL into `webhookPublicUrl` and into the HubSpot app (next section). Publish.

## Build the HubSpot project-app webhook
Free on any HubSpot tier. Check each file against HubSpot's current developer docs (the schema below is from memory and unverified).
1. `npm install -g @hubspot/cli`, then `hs account auth` and `hs account use <name>`.
2. Create the properties first: `n8n_trigger` (single checkbox), `tripleseat_lead_id`, `tripleseat_sync_date`, `tripleseat_sync_status`. Make the form set `n8n_trigger` to `true` (hidden field default `true`, or a HubSpot workflow).
3. `hs project create` (empty project), then `cd` into the project. Add `src/app/app-hsmeta.json` (type `app`, `distribution: private`, static auth, scopes `crm.objects.contacts.read` and `.write`) and `src/app/webhooks/webhooks-hsmeta.json` (type `webhooks`, `targetUrl` = the n8n Production URL, subscription `object.propertyChange` on contact property `n8n_trigger`). Files contain only the JSON.
4. `hs project upload`, deploy in HubSpot (Development → Projects), install the app on the portal.
5. Copy the app's **Client secret** into `hubspotClientSecret` and its **Access token** into the HubSpot credential.

## Testing
1. Keep `validateOnly` on. On a test contact fill the required fields, a venue and the form fields. Set `n8n_trigger` to `true` (if already `true`, set `false`, save, then `true`).
2. In n8n **Executions**, open the run. **Validate Only: Review Leads** shows each lead. Open **Lead Fields** to see the values.
3. Then `validateOnly` off with `testMode` on: leads are named `HSS test <first name>` in live Tripleseat. Tell Sales to ignore and delete them afterwards.
4. Signature fails? Check `webhookPublicUrl` (exact match), the client secret, and that the HubSpot app is installed.

## Retry a failed contact
n8n cannot resume a run. Read the alert email, then:
1. If it says leads were created: look in Tripleseat first, delete or keep them. For `partial`, clear `tripleseat_sync_status` on the contact. If only the HubSpot update failed, update the contact by hand.
2. Retry: set `n8n_trigger` to `false`, save, then `true`. The webhook only fires when the value changes.
3. A contact stuck on `partial` is skipped with an email until step 1 is done. This stops duplicate leads.

## Cannot be verified from this repo
Nothing here has run on a live n8n instance. The Tripleseat Lead Form API field names, date format, JSON body format and the lead ID field in its response are unverified (the docs page could not be read). Run validate-only, then one test lead, and compare with the Tripleseat docs.
