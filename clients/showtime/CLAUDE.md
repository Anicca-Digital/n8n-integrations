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
| `workflows/hubspot-to-tripleseat/showtime__hubspot-tripleseat-lead-sync__v1.json` | Main workflow |
| `workflows/hubspot-to-tripleseat/showtime__error-handler__v1.json` | Error workflow (emails Showtime) |
| `code-nodes/*.js` | Code node JS, one file per node. The workflow JSON is the source of truth; keep both in the same commit |
| `BUILD_RECORDS.md` | Resolved IDs and open items |

## Rules
- **Versioning:** a behaviour change is a new `v<n+1>` file; `git mv` the old one into `workflows/hubspot-to-tripleseat/archive/`.
- **Never commit pinData, the HubSpot client secret, or any token.** `Config.hubspotClientSecret` is pasted in the n8n editor only. Blank it before every export, then search the export for `eyJ`, `Bearer` and the secret.
- **No retry on Create Tripleseat Lead.** Retry on the HubSpot GET and PATCH only (idempotent).
- **Failure state:** on partial or failed leads the form properties and `n8n_trigger` are NOT cleared. A `partial` status blocks the next run for that contact until someone clears `tripleseat_sync_status` (duplicate guard).
- **Shipped safe:** `validateOnly: true`, `testMode: true` in Config. Both must be switched off deliberately at go-live.
- All IDs, lookup tables and switches live in the **Config** node.

## Known deviations (deliberate, raised with the consultant 2026-12-06)
- **Webhook node has `authentication: none`** (validator ERROR `webhook-no-auth`). The agreed trigger is a HubSpot project-app webhook, which cannot send a custom header, so the request is verified with HubSpot's v3 signature inside the first Code node. Needs `require('crypto')` to be allowed in the Cloud Code node (manual check). If that is blocked, replace the check with a Crypto node.
- Leads are created for every venue even if an earlier venue failed (no stop on first failure). Reason: HubSpot batches contacts per request, and the summary groups by contact. Result is the same state either way: `partial` plus an alert listing what was created.
- Validator WARNs accepted: `fanout-mode` on Summarise Per Contact and Raise Run Result (they deliberately group all items), `fanout-side-effect` on Update HubSpot Contact (runs once per contact after the summary), `if-after-http` on Is n8n_trigger Still True? (deliberately tests the HubSpot response), `no-error-workflow` (set manually, README step).

## Instance facts
| Fact | Value |
|---|---|
| n8n version | "latest", not confirmed. Authored against shared-knowledge typeVersions, **no Showtime export to check them against** |
| Cloud or self-hosted | Cloud (Starter, execution-based billing) |
| Error handler workflow ID | None yet; import `showtime__error-handler__v1.json` first |
| Credential names | See Systems above (planned, not yet created) |
| Consultant access level | UNKNOWN (ask) |
| Workflow IDs | UNKNOWN until import |

Typeversions used: Webhook 2.1, Code 2, HTTP Request 4.2, IF 2.3, NoOp 1, Email Send 2, Error Trigger 1, Sticky Note 1. Ask Showtime for an export of any workflow to confirm.
