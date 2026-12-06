# Showtime: HubSpot wedding enquiry → Tripleseat leads

A wedding enquiry on the HubSpot form creates one lead per selected venue in Tripleseat. Showtime owns and maintains this flow. Rules and facts for editors: `CLAUDE.md`. Open items: `BUILD_RECORDS.md`.

## How it works
1. The enquiry form creates or updates the HubSpot contact and `n8n_trigger` becomes `true`.
2. A HubSpot project-app webhook subscription on `n8n_trigger` posts to the n8n webhook. n8n answers 200 straight away.
3. **Verify HubSpot Signature And Extract Contacts**: checks HubSpot's signature. Keeps only events where `n8n_trigger` changed to `true` (the reset to `false` also fires an event and ends here).
4. **Get HubSpot Contact** reads the contact. **Is n8n_trigger Still True?** drops duplicate or late events.
5. **Validate Contact**: first name, last name, email and phone are required, otherwise the run fails and Showtime gets an email. Nothing is created or cleared.
6. **Build Lead Payloads**: one lead per ticked venue (venue → `location_id`, referral → `referral_source_id`, both from Config). Unknown values fail the run.
7. **Validate Only Mode?** If on, it stops here and shows the payloads. Nothing is sent.
8. **Create Tripleseat Lead** posts each lead. No automatic retry.
9. **Summarise Per Contact** → **Build HubSpot Update** → **Update HubSpot Contact**:
   - all leads created: write first lead ID, sync date, status `synced`, clear the 8 form properties, set `n8n_trigger` to `false`
   - some created (`partial`) or none (`failed`): write status (and first lead ID) only. Form data and `n8n_trigger` stay.
10. **Raise Run Result** fails the execution on `partial` or `failed`, so the error workflow emails Showtime with the leads that were created.

Per enquiry: 1 execution, plus 1 short execution when n8n resets `n8n_trigger` (HubSpot fires an event for that change).

## Go-live switches (Config node)
| Setting | Testing | Go-live |
|---|---|---|
| `validateOnly` | `true` first | `false` |
| `testMode` | `true` (leads named "HSS test") | `false` |
| `skipSignatureCheck` | `false` (only `true` for pinned data in the editor) | `false` |

## Import and setup order
1. Import `showtime__error-handler__v1.json`. Connect the SMTP credential. Set the TODO addresses in **Build Alert Email**.
2. Import `showtime__hubspot-tripleseat-lead-sync__v1.json`. Settings → Error Workflow → pick the error handler.
3. Create credentials, then click into every credentialed node and confirm the "not connected" warning is gone:
   - `Showtime HubSpot App Token` (HubSpot, scopes `crm.objects.contacts.read` and `crm.objects.contacts.write`)
   - `Showtime Tripleseat Lead Form Key` (Query Auth, parameter name from the Tripleseat docs)
   - `Showtime SMTP`
4. Fill every `TODO` in **Config** (search for `TODO`). Paste the HubSpot client secret in the editor only.
5. Check in the Code node settings that `require('crypto')` works (n8n Cloud). If it is blocked, tell Anicca.
6. Open **HubSpot Webhook**, copy the **Production URL**, put it in Config `webhookPublicUrl` and in the HubSpot app (next section). Publish the workflow.

## Build the HubSpot project-app webhook
HubSpot native webhooks need a developer-platform **project** with an app. They are free on any HubSpot tier. Check each step against HubSpot's current developer docs: the file names and subscription names below are from memory and unverified.
1. Install the CLI and sign in: `npm install -g @hubspot/cli`, then `hs account auth` (a developer account or the Showtime portal).
2. Create the project: `hs project create`, choose the app template. Open the project folder.
3. In the app config, use static auth with the scopes `crm.objects.contacts.read` and `crm.objects.contacts.write`.
4. Add a webhooks component (`src/app/webhooks/webhooks-hsmeta.json`) with:
   - `targetUrl`: the n8n **Production URL** (not the test URL)
   - one subscription: object type **contact**, event **property change**, property **`n8n_trigger`**, active
5. Deploy: `hs project upload`, then install the app on the Showtime portal (Development → your app → Install).
6. From the app's Auth page copy the **client secret** into Config `hubspotClientSecret`. It is used to verify every request.
7. HubSpot side: create the contact properties `n8n_trigger` (single checkbox), `tripleseat_lead_id`, `tripleseat_sync_date`, `tripleseat_sync_status` (Anicca creates these). Make the enquiry form set `n8n_trigger` to `true` (hidden field with default `true`, or a HubSpot contact workflow that sets it).
8. Test: submit the form with validate-only on. **Executions** shows the run, and **Validate Only: Review Payloads** shows each lead.

## Change something
- **New venue:** add it to the HubSpot checkbox property, then add `'Venue Name': '<Tripleseat location_id>'` to `venueLocationIds` in Config. Use the value HubSpot stores.
- **New referral source:** same, in `referralSourceIds`.
- **New lead source:** change `leadSourceId` in Config.
- **Custom fields ready:** add them as lead fields in **Build Lead Payloads** and remove the matching lines from `additional_information`. Update `clients/showtime/code-nodes/build-lead-payloads.js` in the same commit.
- Any Code node edit: copy the change into `code-nodes/` in this repo.

## Retry a failed contact
n8n cannot resume a run. Read the alert email, then:
1. **If it says leads were created** (`partial`, or the HubSpot update failed): look in Tripleseat first and delete or keep those leads. For `partial`, clear `tripleseat_sync_status` on the contact. If the HubSpot update failed, update the contact by hand.
2. **Retry:** on the contact set `n8n_trigger` to `false`, save, then set it to `true`. A webhook fires only when the value changes, so setting `true` on a contact that is already `true` does nothing.
3. A contact stuck on `partial` is skipped with an email until step 1 is done. This stops duplicate leads.

## Testing leads
Test leads go into live Tripleseat and are named `HSS test <first name>`. Tell Sales to ignore them and delete them afterwards.

## Cannot be verified from this repo
Nothing here has run on a live n8n instance. Field names, date format and the response shape of the Tripleseat Lead Form API are unverified (the docs page could not be read). Run validate-only first, then one test lead, and compare with the Tripleseat docs.
