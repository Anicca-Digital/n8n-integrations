# Existing build: findings from the first five exports

Source: five exports in `existing/` (pinData stripped). Read from the JSON only; nothing has been run. Facts marked **Confirmed (export)** come from the files, the rest is inference to check.

## Exports received
| File | Role | Nodes |
|---|---|---|
| `...TRIGGER_Midnight_Synchronisation` | Schedule, walks Jim2 quote numbers into HubSpot | 9 |
| `...TRIGGER_HubSpot_WebHook_Jim2_Integration_create_Quote_Job` | HubSpot deal-stage webhook, creates Jim2 quote or job | 13 |
| `...SUB_Create_Jim2_Quote` | Creates the Jim2 quote, writes quote number to the deal | 5 |
| `...SUB_Create_Jim2_Company_Card_old` | Creates a Jim2 card, writes `jim2_id` to the company | 7 |
| `MANUAL_TESTING_Create_Company_Card_Customer` | Manual test harness | 3 |

## Second batch (manual utilities, all `active: false`)
Saved to `existing/`, pinData stripped, no tokens found. All **Confirmed (export)**.
| File | What it does |
|---|---|
| `MANUAL_Data_Update_Set_Job_Deals_to_include_Quote_and_Job_IDs` | Searches HubSpot deals where `jim2_type_quote_or_job` = Job, loops, calls `SUB | Convert HS Quote to HS Deal`. One-off back-fill of quote and job ids on job deals. |
| `MANUAL_TESTING_Create_HS_Company` / `_Create_HS_Contact` | Thin test wrappers around `SUB | Create HubSpot Company` and `Create HubSpot Contact` (not supplied). |
| `MANUAL_TESTING_Sync_Jim2_Quotes_from_Table_to_HubSpot` | Reads data table `Quotes - Ebony` (up to 200 rows where `Sync_Status` is not COMPLETE), sets STARTED, calls Sync Quote per row, sets COMPLETE or ERROR. This is the **batch and migration pattern** the previous builder used. |
| `MANUAL_TRIGGER_Sync_Jim2_Quote_Initials_to_HubSpot_Deal` | Finds deals with `deal_owner_not_set` = true and no `jim2_quote_initials`, calls `SUB | Get Quote Owner based on Quote Comments`, writes `jim2_quote_initials`. Owner is derived from quote **comments** (initials), not from an account manager field. |

Observations:
- Extra HubSpot properties in use beyond the design notes: `jim2_type_quote_or_job`, `jim2_job_id`, `jim2_quote_id`, `jim2_quote_initials`, `deal_owner_not_set`, `jim2_object`. Verify each in the portal before use.
- Owner mapping today relies on initials in quote comments. That is the live answer to W15 (BDM to HubSpot user); the mapping logic is in a sub-workflow we do not have yet.
- The `Quotes - Ebony` table sits in the same n8n project as the Midnight tracker (`hwyTt2PrGi6SSr9s`). Its `Quote_ID` list is a ready-made way to run a migration batch with per-quote status, worth reusing instead of the counter loop.
- In the status-table workflow the error branch writes `Sync_Notes` of `ERROR - to be defined` in one path (unfinished), and the success check tests `resultSuccess` exists.
- Search filters on `jim2_quote_initials` use `NOT_HAS_PROPERTY`, fine, but these utilities have no batching limits or pause, and HubSpot search is capped at 10,000 results.

## Third batch (company, contact and Closed Lost utilities, all `active: false`)
Saved to `existing/`, pinData stripped (the Closed Lost export carried a sample schedule run, no tokens). **Confirmed (export)** unless marked.
| File | What it does |
|---|---|
| `MANUAL_Data_Sync_Jim2_Company_Data_to_HubSpot_Company` | Finds HubSpot companies with `jim2_id` but no `legal_company_name`, fetches the Jim2 card (`SUB | Get Jim2 Card (Company) details`), writes `abn`, `legal_company_name`, and `city` if empty. |
| `MANUAL_Data_-_Associate_Contacts_to_Companies` | Walks companies with `jim2_id`, reads Jim2 `Cardfiles/{id}/contacts`, searches HubSpot contacts by `jim2_id`. **Unfinished**: the last `HTTP Request` has no URL and no association is ever created. |
| `TRIGGER_Manual_Sync_HS_Closed_Lost_Deals_from_Jim2_to_HS` | The most complete tracker design: reads Jim2 quotes for **one account manager** (`filter[accountManager.id][-eq]25028`, `CHEV.JACK`), `isActive`, `lastModified > 2026-05-01`; tracks each quote in table `Jim2 HubSpot Quote Sync Trackng` (STARTED, SYNC_SUCCESS, SYNC_UPDATE, ERROR); sets `jim2_account_manager` and `jim2_quote_status` on deals; calls Sync Quote. Has a schedule trigger and a manual trigger, and a hardcoded quote id test (`278520`, `274999`). Several dead nodes (`If1`, `If2`). |
| `DRAFT_Midnight_Sync_HubSpot_Companies_to_JIM2` | Draft. Finds HubSpot companies with `synchronise_to_jim2` = true, looks for a Jim2 match by name and ABN, creates a Jim2 card if none. Create branch has an empty condition (always true) and empty input mapping. Not finished. |
| `MANUAL_Data_Update_Remove_Qs_and_Js_from_Quote_and_Job_IDs` | One-off rename of job deals: strips `Q`/`J` prefixes from the ID at the end of the deal name. Data fix, edits live deal names. |

Observations:
- **Two Jim2 databases.** Reads in this batch use `/Jim_bg/` (probably live). The write flows (create quote, job, company card) use `/Jim_bg_Training/`. Read from live, write to training would explain why creation flows look like tests. Confirm with Selina which is which.
- **Account manager is readable.** The Closed Lost workflow filters on `accountManager.id` and reads `Status`, which contradicts the SOW claim that Account Manager is unavailable. This shows the design intent only; whether the live instance returns it needs a real call. The sync depends on one hardcoded person.
- **Schedule default.** The sample trigger run in the Closed Lost export fired at `00:00:06` Australia/Sydney with an empty interval rule, so an empty rule means midnight on this instance (supports, not proves, the Midnight workflow behaviour).
- **Read and write tokens are separate** (`Get Jim2 Read Token` vs `Get Jim2 Write Token`). Good practice, keep it.
- **Further HubSpot to Jim2 creation** (company cards with `terms: PREPAID` hardcoded) reinforces the scope question in section 1.
- Search calls use `limit: 100` with no paging, so only the first 100 matches are processed (companies, contacts).
- `mode: each` on Execute Workflow nodes appears in two workflows. This mode is deprecated in recent n8n; check the instance version.
- More properties in use: `legal_company_name`, `abn`, `synchronise_to_jim2`, `jim2_account_manager`, `jim2_quote_status`.
- Tracker tables seen so far: `Midnight Tracking Details`, `BAR001:Baresque Tracking Details`, `Quotes - Ebony`, `Jim2 HubSpot Quote Sync Trackng` (sic). Four overlapping ways to track sync state; WF06 needs one.

## Not yet supplied (referenced but missing)
`SUB | Sync Jim2 Quote to HubSpot Deal` (`z8mv8uYDF0vtrNcl`), `SUB | Sync Jim2 Job to HubSpot Deal` (where the audit's broken `if` lives), `SUB | Get Jim2 Write Token`, `SUB | Create Jim2 Job`, `SUB | Get Jim2 Read Token`, `SUB | Get Jim2 Card (Company) details`, `SUB | Find JIM2 Company`, `SUB | Convert HS Quote to HS Deal`, `SUB | Create HubSpot Company`, `Create HubSpot Contact`, `SUB | Get Quote Owner based on Quote Comments`, `SUB | Prep Companies for Quote / Job`, the current Create Jim2 Company Card, any email workflow, any error workflow.

## 1. Scope surprise: HubSpot to Jim2 creation already exists
**Confirmed (export).** A webhook builds Jim2 quotes, jobs and company cards from HubSpot deals (`quotecreate`, `jobcreate` path, `cardfilecreate`). The SOW and decisions list "creating quotes in Jim2 from HubSpot" as **out of scope**, and the design says quotes are created in Jim2 only. Needs a decision from Yeran and Baresque: leave it off, remove it, or document it. Check whether it is switched on in the live instance.

## 2. These look like test or training artefacts
- Jim2 URL path is `Jim_bg_Training` on `baresque.jim2.cloud:28443`. Likely a **training database**, not production. Confirm which Jim2 database the live sync reads.
- Webhook sample payload has `portalId 50565685`, not the Baresque portal `21306972`. The stage values it matches (`contractsent`, `qualifiedtobuy`, `1225171483`) look like another portal's stage IDs, not the Sales Pipeline stages in the design. Confirm which portal the app and token belong to.
- HubSpot credential is named `BAR001:Baresque Prod HubSpot (App Token)` (id `ewpnzjcPxZc2v2Jb`). Confirm that token belongs to portal 21306972.
- All exports are `active: false`. Which of these are live on the instance is unknown.

## 3. Midnight Synchronisation does not do what the spec assumes
**Confirmed (export).**
- It does **not** use a `lastModified` filter. It reads a counter (`Last_Quote_ID_Synchronised` in data table `Midnight Tracking Details`), adds 1, syncs that one quote number, saves it, and loops back while the number is `< 278550` (hardcoded in node `If`).
  - Effects: quotes that already exist are never re-read, so **updates to existing quotes do not sync**; new quotes are picked up only up to 278550, then nothing; a gap or failed number needs a look at how the sub-workflow handles it.
- Schedule node has an empty interval (`{}`). Whether that is midnight depends on n8n defaults. Verify on the instance, do not assume.
- `Set current Jim2 Current JobID` is orphaned (not connected). The tracker has a `Last_Job_ID_Synchronised` column but no job sync is in this workflow.
- No error handling, no run log, no `errorWorkflow` setting.
- The "one-person" condition and BDM/brand filters are not in this file. Look in the Sync Quote sub-workflow.

## 4. HubSpot webhook trigger issues
**Confirmed (export).**
- No signature check (`X-HubSpot-Signature` is sent but not validated). The path is the only secret. Anyone with the URL can trigger Jim2 writes.
- Reads only `body[0]`. HubSpot batches events, so others in the same POST are dropped.
- Stage gate `If Pipeline Stage is Booked` is misnamed (matches `contractsent`, `qualifiedtobuy`, `1225171483`) and combines OR across three values.
- `If Deal Job ID is empty` requires **both** `jim2_job_id` and `jim2_quote_id` to be empty, using an `object notExists` check on string properties. So a deal that already has a quote number never reaches the job path, which looks inconsistent with creating a job from a quote. The false branch has no output (silent drop).
- Uses `associatedVids` (v1 contact ids) passed as an array into a single-contact Get. Fixed 30 s `Wait` instead of checking the result.
- Duplicate protection depends on `jim2_quote_id` being written back after the Jim2 call. If the Jim2 call succeeds and the HubSpot update fails, a re-fire creates a second Jim2 quote.

## 5. Create Jim2 Quote sub-workflow
**Confirmed (export).**
- Calls `quotecreate` with only `customer.cardNo` and a comment holding the HubSpot deal id and name. Inputs include `jim2ContactCardIDs`, unused.
- `Update row(s)` data-table node has a malformed filter (first condition has a value but no column; second is `Value lte quoteNo`) and no matching columns. Writes `Max Jim2 Quote ID` to a different table (`BAR001:Baresque Tracking Details`). Behaviour unclear, test before relying on it.
- `Call SUB | Get Jim2 Write Token` maps no inputs although its schema lists `company` and `typeOfCompany` (copy of the company-card schema).
- Writes HubSpot property `jim2_quote_id`. The design names are `quote_number`, `job_number`, `Jim2 ID`. Check which property names really exist; there may be two parallel sets (`jim2_quote_id`, `jim2_job_id`, `jim2_object` here).

## 6. Hygiene
- Workflow IDs inside callers do not match the IDs in these files (e.g. Create Jim2 Quote called as `awC2bJJZFBK9fNtK`, exported as `TEgvrE06jtSYXqsv`; Get Jim2 Write Token appears as both `8HG9BLLigRcLP1WQ` and `OcliFWiRBLhg01RQ`). The exports are copies or from different places. Confirm which are live before re-linking.
- Hardcoded Jim2 base URL in every HTTP node.
- Exports carried `pinData` with HubSpot request signatures (stripped, not committed). No bearer tokens found.
- Workflow `settings` are inconsistent (some set timezone Australia/Sydney, the midnight one does not).

## Questions to raise
1. Is the HubSpot to Jim2 creation flow wanted, and is it live? (scope)
2. Which Jim2 database and HubSpot portal do the live workflows point at?
3. Send: Sync Quote, Sync Job, Get Jim2 Write Token, Create Jim2 Job, Prep Companies, current Company Card, any other workflows.
4. What is the live schedule time and is the 278550 cap deliberate?
