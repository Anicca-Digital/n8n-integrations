# existing/ : raw exports of the live Baresque n8n workflows

Untouched copies (pinData stripped; Jim2 OAuth client id and secret in the token workflows replaced with `REDACTED`). Do not edit. Fixed versions go in `../workflows/`.

| Folder | Contents |
|---|---|
| `1-live-triggers/` | Workflows marked active in the export that start the sync: Midnight Quotes, Midnight Jobs, shared-inbox email logging, email webhook |
| `2-jim2-to-hubspot-subs/` | Sub-workflows used by the sync: Quote and Job sync, details and totals, owner from comments, company prep, inbox attachments |
| `3-companies-contacts-subs/` | Create, find and read companies and contacts in HubSpot and Jim2 |
| `4-jim2-auth/` | Read and write token workflows (secrets redacted) |
| `5-hubspot-to-jim2-creation/` | HubSpot to Jim2 quote, job and company creation. Out of scope in the SOW; confirm if live |
| `6-manual-and-test/` | Manual data fixes, test harnesses, one-off utilities |
| `7-superseded/` | Older counter-based Midnight Synchronisation |

Findings: `../EXISTING_BUILD_FINDINGS.md`. "Active" is the export flag only; confirm on the instance.
