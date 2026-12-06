# Showtime Event Group: HubSpot → Tripleseat leads

Read this before editing anything in `clients/showtime/`. `README.md` has the flow, setup and retry steps; this file holds the rules and facts. Showtime owns, hosts and maintains n8n after handover (Anicca build, integration-only SOW).

## Scope (SOW)
Leads only. No Tripleseat contact or account lookup or creation. No HubSpot company or deal creation. No Tripleseat → HubSpot sync (later phase). No nurture emails.

## Systems
- **HubSpot**: wedding enquiry form creates/updates a contact. A HubSpot **project app** (developer platform) webhook subscription on `n8n_trigger` calls n8n. n8n reads and updates the contact through the API. Credential: `Showtime HubSpot App Token` (`hubspotAppToken`).
- **Tripleseat**: Lead Form API, one lead per venue. Credential: `Showtime Tripleseat Lead Form Key` (`httpQueryAuth`, query parameter name per Tripleseat docs, TBC). Tripleseat spam detection must be off on the lead form.
- **Alerts**: SMTP credential `Showtime SMTP` (`smtp`).
- Credential names above are chosen by Anicca. None exist on Showtime's instance yet (confirmed with the consultant 2026-12-06); create them with these names or edit the nodes.

## Files
| Path | What |
|---|---|
| `workflows/hubspot-to-tripleseat/showtime__hubspot-tripleseat-lead-sync__v2.json` | Main workflow. No Code nodes |
| `workflows/hubspot-to-tripleseat/showtime__error-handler__v2.json` | Error workflow (emails Showtime). No Code nodes |
| `workflows/hubspot-to-tripleseat/archive/` | v1 exports and `v1-code-nodes/` (Code-node version, superseded, reference only) |
| `BUILD_RECORDS.md` | Resolved IDs and open items |

## Rules
- **Versioning:** a behaviour change is a new `v<n+1>` file; `git mv` the old one into `workflows/hubspot-to-tripleseat/archive/`.
- **No Code nodes (v2).** Showtime edits the flow in the n8n UI: values in the **Settings** node, one row per Tripleseat field in **Lead Fields**, one JSON line per cleared property in **Update HubSpot: Synced**. Keep it that way; a `code-nodes/` folder is not needed.
- **Never commit pinData, the HubSpot client secret, or any token.** `Settings.hubspotClientSecret` is pasted in the n8n editor only. Blank it before every export, then search the export for `eyJ`, `Bearer` and the secret.
- **No retry on Create Tripleseat Lead.** Retry on the HubSpot GET and PATCH only (idempotent).
- **Failure state:** on partial or failed leads the form properties and `n8n_trigger` are NOT cleared. A `partial` status blocks the next run for that contact until someone clears `tripleseat_sync_status` (duplicate guard).
- **Shipped safe:** `validateOnly: true`, `testMode: true` in Settings. Both must be switched off deliberately at go-live.
- All IDs, lookup tables and switches live in the **Settings** node.

## Known deviations (deliberate, raised with the consultant 2026-12-06)
- **Webhook node has `authentication: none`** (validator ERROR `webhook-no-auth`). The agreed trigger is a HubSpot project-app webhook, which cannot send a custom header, so the request is verified with HubSpot's v3 signature using the Extract From File and Crypto (HMAC) nodes, then an IF.
- Leads are created for every venue even if an earlier venue failed (no stop on first failure). The outcome (`synced`, `partial`, `failed`) is worked out per contact afterwards.
- HubSpot batches contacts per request, so **Next Contact** (Loop Over Items, batch 1) runs one contact at a time. A stop on one contact ends the run; contacts after it keep `n8n_trigger = true` and need the retry step.
- Lead body is sent as JSON `{ "lead": { ... } }` (unverified against the Tripleseat docs; v1 sent form-encoded). Blank fields are dropped with `.compact()`.
- Validator WARNs accepted: `fanout-side-effect` (Create Tripleseat Lead runs once per venue on purpose; the update nodes run once per contact after **Combine Venue Results**), `if-after-http` on Still Triggered? (tests the HubSpot response on purpose), `if-stacked-conditions` (the required-field and TODO checks are meant to hold several visible conditions), `no-error-workflow` (set manually, README step).

## Instance facts
| Fact | Value |
|---|---|
| n8n version | "latest", not confirmed. Authored against shared-knowledge typeVersions, **no Showtime export to check them against** |
| Cloud or self-hosted | Cloud (Starter, execution-based billing) |
| Error handler workflow ID | None yet; import `showtime__error-handler__v1.json` first |
| Credential names | See Systems above (planned, not yet created) |
| Consultant access level | UNKNOWN (ask) |
| Workflow IDs | UNKNOWN until import |

Typeversions used (checked against n8n-nodes-base 3.4.3, using the oldest version that has the needed fields so an older Cloud build still imports): Webhook 2.1, Extract From File 1, Edit Fields (Set) 3.4, Crypto 1, IF 2.3, Filter 2.2, Split Out 1, Remove Duplicates 2, Loop Over Items 3, HTTP Request 4.2, Aggregate 1, Stop and Error 1, No Operation 1, Error Trigger 1, Send Email 2, Sticky Note 1. A Showtime export is still the best proof.
