# Baresque: Jim2 → HubSpot (fix, not rebuild)

Read this before editing anything in `clients/baresque/`. Background lives in `context/` (read the relevant file, do not paste it here).

## Situation
An earlier third party (Ucidity, now closed) built the n8n integration on a self-hosted Hostinger instance. Nobody at Baresque knows it. Anicca is **fixing it, not rebuilding**, and must keep a written record. JJ at Baresque judges the result.

## Systems
- **Jim2** (Web API, JSON:API, `token` auth). Source of truth. Version not yet checked (docs read: 4.6.9882.203).
- **HubSpot** portal `21306972` (Sales Hub Pro, Marketing Hub Enterprise). Sales Pipeline holds Jim2 quotes and jobs.
- **Shopify** (headless site plus BDM draft orders). Order → lead is mostly HubSpot work, n8n is the fallback.
- **Outlook / M365** quote inbox (name and access open, W50).

## Context files
| File | Use for |
|---|---|
| `context/project-overview.md` | Client, brands, systems, people, scope, timeline |
| `context/n8n-existing-build.md` | What exists, what the audit found wrong |
| `context/n8n-workflow-specs.md` | WF06, WF07, WF08, WF17, migration, WF04/18 specs |
| `context/jim2-api.md` | Endpoints, fields, writable fields |
| `context/shopify-and-hubspot.md` | Pipelines, properties, associations |
| `context/decisions-open-questions-scope.md` | Decisions, open questions, risks, scope |

## Status caveat
Context docs were written 29 Nov 2026 from information up to 17 Nov. The Sheet, Miro board and later emails were not read. The Sheet and board are the design record and win over these docs. Ask Yeran whether these moved before relying on a date or status: the reply to Christian on real-time quote creation (WF17), the Data Hub Starter decision, access from Baresque, the build start date.

## Folders
- `existing/`: raw exports of the live workflows, **untouched copies**, grouped in numbered subfolders (see `existing/README.md`). Strip `pinData` first. Jim2 OAuth secrets are redacted.
- `workflows/`: our fixed versions, `baresque__<process>__v<n>.json`. Superseded files go to `workflows/archive/` with `git mv`.
- `code-nodes/`: Code node JS extracted from workflows.
- `BUILD_RECORDS.md`: resolved IDs, credential names, open items (create once exports arrive).

## Rules specific to this client
- Use British/Australian spelling in everything written.
- Never invent data, picklist options, numbers, field names or client decisions. If unknown, write TBC, name the question and the owner.
- Check every HubSpot or Jim2 capability claim against vendor docs (developers.hubspot.com, knowledge.hubspot.com, Jim2 Web API help) before relying on it.
- No personal opinions about client staff in anything the client may see (workflow notes, sticky notes, shared README text).
- Workflow numbers WF01 to WF18 are append-only and never change. Only WF06, WF07, WF08, WF17 (and WF04 only if its fallback is needed) are built here.
- Keep the existing naming on workflows we touch: `BAR001:Baresque | SUB | <name>`. New workflows use the same prefix plus the WF id (proposal, not agreed).
- Jim2 is the source of truth. n8n writes only the fields each spec lists. The only HubSpot → Jim2 write is expected close date → `DateReq` (WF08), conditional on W24. Never PATCH a quote `Status`.
- Nightly update must not overwrite dates or Closed Lost deals sales changed in HubSpot. Define the owned-field list before editing.
- Match on quote number, job number, Jim2 ID. Link jobs to quotes on `quoteNo`.
- Do not copy Jim2 `FooterText` into HubSpot.
- Do not build the product sync (on hold). WF17 (quote email) is a change request, only if the trigger is missing.
- Test against the real Jim2 API before trusting docs (`totalTF`, `totalTP`, `DateReq` write). Property names in the specs are proposed, verify in the portal.
- Work in a test copy; do not edit the live instance until a copy exists.

## Instance facts
An export in this folder always wins over a recorded value here.

| Fact | Value |
|---|---|
| n8n version | UNKNOWN (ask) |
| Hosting | Self-hosted, Hostinger. Two hosts seen: `n8n.srv1204236.hstgr.cloud` (receives live email webhooks with 0 errors, likely current) and `n8n.srv849869.hstgr.cloud` (old; its HubSpot webhook fails 100%). Confirm |
| Error handler workflow ID | UNKNOWN |
| Credential names | UNKNOWN until exports arrive |
| Known workflows | `BAR001:Baresque \| SUB \| Sync Jim2 Quote to HubSpot Deal`, `BAR001:Baresque \| SUB \| Sync Jim2 Job to HubSpot Deal` (full list not written down) |
| Access level | UNKNOWN (W17 open) |

## Known validator findings
None recorded yet. Run the validator on the exports and record ERRORs here before changing anything.

## First steps
1. Export the live workflows into `existing/` (strip `pinData`); read `context/n8n-existing-build.md`.
2. Confirm access: n8n admin, Hostinger, Jim2 Web API login (Selina), HubSpot private app token, Shopify admin (W17).
3. Check how the existing workflows handle the midnight schedule, the BDM filter, and contact and job association; compare with the specs.
4. Check whether any workflow triggers on an email to the quote inbox (audit found none).
5. Confirm the Jim2 version with Selina (docs read were 4.6.9882.203).
