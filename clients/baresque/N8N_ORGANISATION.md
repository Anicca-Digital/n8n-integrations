# Baresque in n8n: folders, tags and keep/delete

Built from the 39 exports plus the 9 new v2 workflows. Status is a recommendation. Nothing is deleted on the instance by this document.

## Folders
```
Baresque
├── 01 Jim2 to HubSpot sync
├── 02 Email logging
├── 03 Company and contact helpers
├── 04 Migration and data fixes
├── 05 Parked HubSpot to Jim2 (out of scope)
└── 99 Archive
```
One folder per business function, with triggers and their sub-workflows together. Folders are created in the n8n UI; they cannot be set by pasting JSON.

## Tags (three per workflow: status, role, area)
- **Status** (one): `KEEP`, `REPLACED-BY-V2`, `REVIEW`, `ARCHIVE`, `DELETE`
- **Role** (one): `trigger`, `sub`, `manual`, `test`
- **Area** (one): `sync`, `email`, `company-contact`, `auth`, `hs-to-jim2`, `migration`
- New workflows also get `v2`.

Counts (existing 39): ARCHIVE 8, DELETE 9, KEEP 10, REPLACED-BY-V2 9, REVIEW 3 ; plus 11 new v2 KEEP.

## Per workflow
| Folder | n8n workflow name | Status | Role | Area | Why |
|---|---|---|---|---|---|
| 01 Jim2 to HubSpot sync | BAR001: SUB \| Get Quote Owner based on Quote Comments | `REPLACED-BY-V2` | `sub` | `sync` | Replaced by v2 helper. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Convert HS Quote to HS Deal | `REPLACED-BY-V2` | `sub` | `sync` | Replaced by v2 helper. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Jim2 Job details | `REPLACED-BY-V2` | `sub` | `sync` | Replaced by v2 helper. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Jim2 Job total | `REPLACED-BY-V2` | `sub` | `sync` | Replaced by v2 helper. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Jim2 Quote details | `REPLACED-BY-V2` | `sub` | `sync` | Replaced by v2 helper. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Sync Jim2 Job to HubSpot Deal | `REPLACED-BY-V2` | `sub` | `sync` | v2 job worker replaces it. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Sync Jim2 Quote to HubSpot Deal | `REPLACED-BY-V2` | `sub` | `sync` | v2 quote worker replaces it. |
| 01 Jim2 to HubSpot sync | TRIGGER: Midnight Sync Jim2 Jobs from Jim to HubSpot | `REPLACED-BY-V2` | `trigger` | `sync` | Live nightly job sync. v2 dispatcher replaces it. |
| 01 Jim2 to HubSpot sync | TRIGGER: Midnight Sync Jim2 Quotes from Jim to HubSpot | `REPLACED-BY-V2` | `trigger` | `sync` | Live nightly quote sync. v2 dispatcher replaces it. Unpublish after v2 is verified. |
| 02 Email logging | BAR001:Baresque \| TRIGGER \| New HubSpot shared Inbox message | `KEEP` | `trigger` | `email` | Live and healthy (506 events, 0 errors). Repair candidate: duplicate and wrong-deal logging. |
| 02 Email logging | SUB \| Add Inbox attachment to HS Deal | `KEEP` | `sub` | `email` | Used by the shared inbox flow (PDF quote attachments). |
| 02 Email logging | WEBHOOK \| Get latest email from Contact and log to Deal | `KEEP` | `trigger` | `email` | Live and healthy (about 1,670 events, 0 errors). Repair candidate. |
| 02 Email logging | BAR001:Baresque \| SUB \| Quote Email to Deal and Contacts (v2) | `KEEP` | `sub` | `email` | New v2 (not yet imported) |
| 02 Email logging | BAR001:Baresque \| TRIGGER \| Quote Email from HubSpot Inbox (v2) | `KEEP` | `trigger` | `email` | New v2 (not yet imported) |
| 03 Company and contact helpers | BAR001:Baresque \| SUB \| Create HubSpot Company | `KEEP` | `sub` | `company-contact` | Called by the v2 quote worker. Tidy in batch 1b. |
| 03 Company and contact helpers | BAR001:Baresque \| SUB \| Create HubSpot Contact | `KEEP` | `sub` | `company-contact` | Called by Create HubSpot Company. Uses a shared counter table. Tidy in batch 1b. |
| 03 Company and contact helpers | BAR001:Baresque \| SUB \| Get Jim2 Card (Company) details | `KEEP` | `sub` | `company-contact` | Called by Create HubSpot Company. Still uses the old read token workflow. |
| 03 Company and contact helpers | BAR001:Baresque \| SUB \| Get Jim2 Card (Contact) details | `KEEP` | `sub` | `company-contact` | Called by Create HubSpot Contact. Still uses the old read token workflow. |
| 03 Company and contact helpers | BAR001:Baresque \| SUB \| Get Jim2 Read Token | `KEEP` | `sub` | `auth` | Still called by the company and contact helpers. Contains a plaintext secret: rotate it. Archive after batch 1b. |
| 03 Company and contact helpers | SUB \| Data - Associate Contacts to single Company | `KEEP` | `sub` | `company-contact` | Called by the v2 quote worker. Messy, tidy in batch 1b. |
| 03 Company and contact helpers | SUB \| Find HubSpot Company | `KEEP` | `sub` | `company-contact` | Called by Create HubSpot Company. |
| 04 Migration and data fixes | BAR001: MANUAL TRIGGER \| Sync Jim2 Quote Initials to HubSpot Deal | `REVIEW` | `manual` | `migration` | Backfills owner initials on deals. Useful for migration; confirm with the owner mapping (W15). |
| 04 Migration and data fixes | MANUAL TESTING Sync Jim2 Quotes from Table to HubSpot | `REVIEW` | `manual` | `migration` | Status-table batch pattern (STARTED, COMPLETE, ERROR). Template for the migration run. |
| 04 Migration and data fixes | MANUAL \| Data \| Sync Jim2 Company Data to HubSpot Company | `REVIEW` | `manual` | `migration` | Backfills legal name, ABN and suburb on companies. Useful for migration. |
| 05 Parked HubSpot to Jim2 (out of scope) | BAR001:Baresque \| SUB \| Create Jim2 Company Card | `ARCHIVE` | `sub` | `hs-to-jim2` | Creates Jim2 company cards (out of scope). |
| 05 Parked HubSpot to Jim2 (out of scope) | BAR001:Baresque \| SUB \| Create Jim2 Quote | `ARCHIVE` | `sub` | `hs-to-jim2` | Creates quotes in Jim2 (out of scope). Writes to the training database. |
| 05 Parked HubSpot to Jim2 (out of scope) | BAR001:Baresque \| SUB \| Prep Companies for Quote / Job | `ARCHIVE` | `sub` | `hs-to-jim2` | Only used by the HubSpot-to-Jim2 webhook. |
| 05 Parked HubSpot to Jim2 (out of scope) | BAR001:Baresque \| TRIGGER \| HubSpot WebHook > Jim2 Integration create Quote / Job | `ARCHIVE` | `trigger` | `hs-to-jim2` | Out of scope in the SOW. Its HubSpot webhook failed 1,663 of 1,663 times. Unpublish, then delete the HubSpot subscription. |
| 05 Parked HubSpot to Jim2 (out of scope) | DRAFT: Midnight Sync HubSpot Companies to JIM2 | `ARCHIVE` | `trigger` | `hs-to-jim2` | Unfinished draft (empty conditions). Out of scope. |
| 99 Archive | MANUAL Data Update \| Remove Qs and Js from Quote and Job IDs | `ARCHIVE` | `manual` | `migration` | One-off deal rename. Archive once you confirm it was run. |
| 99 Archive | MANUAL Data Update \| Set Job Deals to include Quote and Job IDs | `ARCHIVE` | `manual` | `migration` | One-off backfill. Archive once you confirm it was run. |
| 99 Archive | SUB \| Find JIM2 Company | `ARCHIVE` | `sub` | `hs-to-jim2` | Only used by the unfinished HubSpot-to-Jim2 draft. |
| 99 Archive | BAR001:Baresque \| SUB \| Create Jim2 Company Card (old) | `DELETE` | `sub` | `hs-to-jim2` | Older duplicate of the current company card workflow. |
| 99 Archive | BAR001:Baresque \| SUB \| Get Jim2 TRAINING Write Token | `DELETE` | `sub` | `auth` | Contains a plaintext secret, inactive, misleading name. Redacted copy is in git. |
| 99 Archive | BAR001:Baresque \| SUB \| Get Jim2 Write Token | `DELETE` | `sub` | `auth` | Contains a plaintext secret. Only the HubSpot-to-Jim2 flow uses it. Redacted copy is in git. |
| 99 Archive | BAR001:Baresque \| TRIGGER \| Midnight Synchronisation | `DELETE` | `trigger` | `sync` | Older counter-based sync, replaced by the account-manager version. Confirm it is unpublished first. |
| 99 Archive | MANUAL TESTING Create Company Card (Customer) | `DELETE` | `test` | `hs-to-jim2` | Test wrapper only. |
| 99 Archive | MANUAL TESTING Create HS Company | `DELETE` | `test` | `company-contact` | Test wrapper only. |
| 99 Archive | MANUAL TESTING Create HS Contact | `DELETE` | `test` | `company-contact` | Test wrapper only. |
| 99 Archive | MANUAL \| Data - Associate Contacts to Companies | `DELETE` | `manual` | `company-contact` | Unfinished (a node has no URL, no association is ever made). Superseded by the single-company version. |
| 99 Archive | TRIGGER: Manual Sync HS Closed Lost Deals from Jim2 to HS | `DELETE` | `manual` | `sync` | Misnamed older copy of the live quote sync. Nothing calls it. |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Convert HS Quote to HS Job Deal (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Jim2 Job details (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| TRIGGER \| Sync Jim2 Jobs to HubSpot (v2) | `KEEP` | `trigger` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Sync Jim2 Job to HubSpot Deal (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Jim2 Job total (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Jim2 Quote details (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Get Quote Owner from Quote Comments (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| TRIGGER \| Sync Jim2 Quotes to HubSpot (v2) | `KEEP` | `trigger` | `sync` | New v2 (not yet imported) |
| 01 Jim2 to HubSpot sync | BAR001:Baresque \| SUB \| Sync Jim2 Quote to HubSpot Deal (v2) | `KEEP` | `sub` | `sync` | New v2 (not yet imported) |

**Not exported:** `SUB | Create Jim2 Job` (called only by the HubSpot-to-Jim2 webhook): tag `ARCHIVE`, folder `05`, same fate as the rest of that flow.

## Safe order for retiring the old ones
1. Import and test the v2 workflows (see `workflows/README.md`).
2. Unpublish the old live triggers on cutover day; leave them in place.
3. After about two weeks of clean v2 runs, move `REPLACED-BY-V2` workflows to `99 Archive` (use n8n's Archive if your version has it).
4. `DELETE` items: rotate the Jim2 secret first (three of them hold it), then delete. Copies stay in git under `existing/`.
5. `ARCHIVE` items stay (unpublished) until JJ confirms the HubSpot-to-Jim2 flow is not wanted.
