# Showtime Event Group: HubSpot → Tripleseat leads

Read this before editing anything in `clients/showtime/`. `README.md` has the flow, setup and retry steps; this file holds the rules and facts. Showtime owns, hosts and maintains n8n after handover (Anicca build, integration-only SOW).

## Scope (SOW)
Leads only. No Tripleseat contact or account lookup or creation. No HubSpot company or deal creation. No Tripleseat → HubSpot sync (later phase). No nurture emails.

## Systems
- **HubSpot**: the enquiry form updates a contact. A HubSpot **project app** webhook subscription on `n8n_trigger` calls n8n. n8n reads and updates contacts in batches through the API. Credential on Showtime's instance: **`HubSpot Service Key account`** (credential type `hubspotAppToken`, shown as "HubSpot Service Key" in n8n 3.x; confirmed from screenshots 2026-12-07).
- **Tripleseat**: Lead Form API, one lead per venue. Public key is stored by Showtime in n8n as credential **`Query Auth account`** (`httpQueryAuth`), per Tanuj Gupta's email 2026-12-07. Spam detection must be off on the lead form.
- **Alerts**: SMTP credential `Showtime SMTP` (`smtp`, not yet created).

## Files
| Path | What |
|---|---|
| `workflows/hubspot-to-tripleseat/showtime__hubspot-tripleseat-lead-sync__v2.json` | Main workflow (10 nodes) |
| `workflows/hubspot-to-tripleseat/showtime__error-handler__v2.json` | Error workflow (2 nodes) |
| `code-nodes/*.js` | JS of the 4 Code nodes (`read-events.js`, `build-leads.js`, `summarise-results.js`, `finish.js`). The workflow JSON is the source of truth; change both in one commit |
| `workflows/hubspot-to-tripleseat/archive/` | v1 exports and `v1-code-nodes/`, superseded, reference only |
| `BUILD_RECORDS.md` | Resolved IDs and open items |

## Rules
- **Versioning:** a behaviour change is a new `v<n+1>` file; `git mv` the old one into `archive/`. (An interim v2 with no Code nodes was deleted on request before it was ever imported; the current v2 replaces it.)
- **One mapping table:** Settings `leadFieldMap` holds every Tripleseat field to HubSpot property pair. `location_id` is the venue (split on `;`, looked up in `venueIdMap`), `custom_<ID>` is a custom field (checked against `customFieldOptions`), `additional_information` is the general-information answer (Partner Name is appended on a new line from `partnerNameProperty`). Referral is plain text in `referral_source_other`.
- **Settings node is the only place for values.** Property lists are derived from it (`leadFieldMap`, `partnerNameProperty`, `propertiesToClear`), so there is no second list to keep in step.
- **Never commit pinData or any token.** The webhook output in pinData can carry request headers and cookies. Strip it before every export, then search the export for `eyJ` and `Bearer`.
- **Contact note:** after the contact update, **Create HubSpot Note** adds a note per contact (table: venue, Tripleseat lead ID, pushed yes/no, details), for synced, partial and failed runs. Needs the notes write scope (`crm.objects.contacts.write` plus notes) on the HubSpot Service Key. No retry (a retry could duplicate the note). If only the note fails, Finish emails a "no action needed for the leads" message.
- **No retry on Create Tripleseat Lead.** Retry only on HubSpot batch read and batch update (idempotent).
- **Failure state:** on `partial` or `failed` the form properties and `n8n_trigger` are NOT cleared. A `partial` status blocks the next run for that contact until `tripleseat_sync_status` is cleared (duplicate guard). For `partial` the team creates the failed venue by hand; re-triggering would duplicate the leads that exist.
- **No validate-only or test mode** (Showtime decision 2026-12-07). Every run creates real leads. Test with a throwaway contact and delete the lead afterwards.

## Known deviations (deliberate)
- **Webhook node has `authentication: none`** (validator ERROR `webhook-no-auth`). The agreed trigger is a HubSpot project-app webhook, which cannot send a custom header. No signature check (Showtime decision 2026-12-07): **Build Leads** only acts on contacts whose `n8n_trigger` is `true` in HubSpot, and the contact is re-read from HubSpot, so a forged request cannot inject lead data. Residual risks accepted: a leaked URL can burn executions, and a forged event during a real run could duplicate leads. Keep the URL private; rotate the webhook `path` if it leaks.
- Leads for every venue are attempted even if an earlier venue fails. One bad contact (missing field, no venue) stops the whole run with a clear email; other contacts in that HubSpot batch keep `n8n_trigger = true` and need the retry step. Batches of several contacts are rare.
- Lead body is JSON `{ "lead": {...}, "simple_error_messages": true }` to `/v1/leads/create.json`; custom fields go in `lead.custom_field_values_attributes` (`[{id:"", custom_field_id, value}]`), per the Tripleseat docs PDF (2026-12-07). Venues map to Tripleseat location IDs in Settings `venueIdMap` (supplied by Showtime 2026-12-08; an unknown venue stops the run before anything is created). Budget Range is a dropdown: `customFieldOptions` holds the allowed text and Build Leads matches HubSpot values to it on the digits and + for ranges (e.g. "$200-$250 per person" matches "$200 - $250"), otherwise ignoring case and spaces. Tripleseat returns HTTP 200 even when it rejects a lead, so Summarise Results checks for a non-empty `errors` collection (response text can be in `body` or `data`). Event date defaults to `YYYY-MM-DD` (Showtime's instance is DD-MM-YYYY but has flipped to US format; test and flip in Settings). The response has no documented lead ID (blank write-back if none). Referral goes to `referral_source_other` (text). The public key stays in the `Query Auth account` credential, never in the endpoint URL.
- Validator WARNs accepted: `fanout-mode` on Summarise Results and Finish (they deliberately take all items), `fanout-side-effect` and `retry-on-create` on Update HubSpot Contacts (runs once, after Summarise Results; the batch update is idempotent), `no-error-workflow` (set manually, README step).

## Instance facts
| Fact | Value |
|---|---|
| n8n version | "latest", not confirmed |
| Cloud or self-hosted | Cloud (Starter, execution-based billing) |
| Error handler workflow ID | None yet; import the error handler first |
| Credential names | See Systems |
| Consultant access level | UNKNOWN (ask) |
| Workflow IDs | UNKNOWN until import |

Typeversions used (checked against n8n-nodes-base 3.4.3, oldest version that has the needed fields): Webhook 2.1, Edit Fields (Set) 3.4, Code 2, HTTP Request 4.2, IF 2.3, Error Trigger 1, Send Email 2, Sticky Note 1. A Showtime export is still the best proof.
