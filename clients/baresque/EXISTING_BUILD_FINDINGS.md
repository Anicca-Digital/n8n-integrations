# Existing build: findings from the exports (39 workflows)

Source: 39 exports in `existing/` (pinData stripped, secrets redacted). The sections below follow the order they arrived in; later sections correct earlier ones where noted. Read from the JSON only; nothing has been run. Facts marked **Confirmed (export)** come from the files, the rest is inference to check.

## Where each export lives
Paths are under `existing/`. Names are shortened (prefix `BAR001_Baresque_` dropped).
| Folder | Files |
|---|---|
| `1-live-triggers/` | `TRIGGER_Midnight_Sync_Jim2_Quotes_from_Jim_to_HubSpot`, `TRIGGER_Midnight_Sync_Jim2_Jobs_from_Jim_to_HubSpot`, `TRIGGER_New_HubSpot_shared_Inbox_message`, `WEBHOOK_Get_latest_email_from_Contact_and_log_to_Deal` |
| `2-jim2-to-hubspot-subs/` | `SUB_Sync_Jim2_Quote_to_HubSpot_Deal`, `SUB_Sync_Jim2_Job_to_HubSpot_Deal`, `SUB_Convert_HS_Quote_to_HS_Deal`, `SUB_Get_Jim2_Quote_details`, `SUB_Get_Jim2_Job_details`, `SUB_Get_Jim2_Job_total`, `SUB_Get_Quote_Owner_based_on_Quote_Comments`, `SUB_Prep_Companies_for_Quote_Job`, `SUB_Add_Inbox_attachment_to_HS_Deal` |
| `3-companies-contacts-subs/` | `SUB_Create_HubSpot_Company`, `SUB_Create_HubSpot_Contact`, `SUB_Get_Jim2_Card_Company_details`, `SUB_Get_Jim2_Card_Contact_details`, `SUB_Find_HubSpot_Company`, `SUB_Find_JIM2_Company`, `SUB_Data_-_Associate_Contacts_to_single_Company` |
| `4-jim2-auth/` | `SUB_Get_Jim2_Read_Token`, `SUB_Get_Jim2_Write_Token`, `SUB_Get_Jim2_TRAINING_Write_Token` (secrets redacted) |
| `5-hubspot-to-jim2-creation/` | `TRIGGER_HubSpot_WebHook_Jim2_Integration_create_Quote_Job`, `SUB_Create_Jim2_Quote`, `SUB_Create_Jim2_Company_Card`, `SUB_Create_Jim2_Company_Card_old`, `DRAFT_Midnight_Sync_HubSpot_Companies_to_JIM2` |
| `6-manual-and-test/` | `MANUAL_TRIGGER_Sync_Jim2_Quote_Initials_to_HubSpot_Deal`, `TRIGGER_Manual_Sync_HS_Closed_Lost_Deals_from_Jim2_to_HS`, `MANUAL_Data_*` (4 data fixes and syncs), `MANUAL_TESTING_*` (4 test harnesses) |
| `7-superseded/` | `TRIGGER_Midnight_Synchronisation` (older counter-based sync) |

## Exports received (first batch)
| File | Role | Nodes |
|---|---|---|
| `...TRIGGER_Midnight_Synchronisation` (now `7-superseded/`) | Schedule, walks Jim2 quote numbers into HubSpot | 9 |
| `...TRIGGER_HubSpot_WebHook_Jim2_Integration_create_Quote_Job` (now `5-hubspot-to-jim2-creation/`) | HubSpot deal-stage webhook, creates Jim2 quote or job | 13 |
| `...SUB_Create_Jim2_Quote` (`5-...`) | Creates the Jim2 quote, writes quote number to the deal | 5 |
| `...SUB_Create_Jim2_Company_Card_old` (`5-...`) | Creates a Jim2 card, writes `jim2_id` to the company | 7 |
| `MANUAL_TESTING_Create_Company_Card_Customer` (`6-...`) | Manual test harness | 3 |

## Second batch (manual utilities, all `active: false`)
Saved to `existing/6-manual-and-test/`, pinData stripped, no tokens found. All **Confirmed (export)**.
| File | What it does |
|---|---|
| `MANUAL_Data_Update_Set_Job_Deals_to_include_Quote_and_Job_IDs` | Searches HubSpot deals where `jim2_type_quote_or_job` = Job, loops, calls `SUB | Convert HS Quote to HS Deal`. One-off back-fill of quote and job ids on job deals. |
| `MANUAL_TESTING_Create_HS_Company` / `_Create_HS_Contact` | Thin test wrappers around `SUB | Create HubSpot Company` and `Create HubSpot Contact` (now in `3-companies-contacts-subs/`). |
| `MANUAL_TESTING_Sync_Jim2_Quotes_from_Table_to_HubSpot` | Reads data table `Quotes - Ebony` (up to 200 rows where `Sync_Status` is not COMPLETE), sets STARTED, calls Sync Quote per row, sets COMPLETE or ERROR. This is the **batch and migration pattern** the previous builder used. |
| `MANUAL_TRIGGER_Sync_Jim2_Quote_Initials_to_HubSpot_Deal` | Finds deals with `deal_owner_not_set` = true and no `jim2_quote_initials`, calls `SUB | Get Quote Owner based on Quote Comments`, writes `jim2_quote_initials`. Owner is derived from quote **comments** (initials), not from an account manager field. |

Observations:
- Extra HubSpot properties in use beyond the design notes: `jim2_type_quote_or_job`, `jim2_job_id`, `jim2_quote_id`, `jim2_quote_initials`, `deal_owner_not_set`, `jim2_object`. Verify each in the portal before use.
- Owner mapping today relies on initials in quote comments. That is the live answer to W15 (BDM to HubSpot user); the mapping logic is in a sub-workflow we do not have yet.
- The `Quotes - Ebony` table sits in the same n8n project as the Midnight tracker (`hwyTt2PrGi6SSr9s`). Its `Quote_ID` list is a ready-made way to run a migration batch with per-quote status, worth reusing instead of the counter loop.
- In the status-table workflow the error branch writes `Sync_Notes` of `ERROR - to be defined` in one path (unfinished), and the success check tests `resultSuccess` exists.
- Search filters on `jim2_quote_initials` use `NOT_HAS_PROPERTY`, fine, but these utilities have no batching limits or pause, and HubSpot search is capped at 10,000 results.

## Third batch (company, contact and Closed Lost utilities, all `active: false`)
Saved to `existing/` (`6-manual-and-test/`, and `5-hubspot-to-jim2-creation/` for the draft), pinData stripped (the Closed Lost export carried a sample schedule run, no tokens). **Confirmed (export)** unless marked.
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

## Batches 4 to 6: the live sync, tokens, email logging, company and contact subs (24 more exports)
All saved to `existing/` in the folders listed above (39 files in total). pinData stripped. **Four Jim2 token workflows had literal OAuth `client_id` and `client_secret` values in HTTP nodes. These are replaced with `REDACTED` in the repo copies** (nothing else was edited). See "Security" below. All **Confirmed (export)** unless marked.

### What is actually live
Exports show `active: true` for the two TRIGGER workflows that run the sync, so these are the ones to treat as live. This is the export flag only; confirm on the instance. The HubSpot private apps section below confirms the two email webhooks are live and healthy, and that the HubSpot to Jim2 creation webhook is failing.
| Workflow | What it really does |
|---|---|
| `TRIGGER | Midnight Sync Jim2 Quotes from Jim to HubSpot` (active) | Midnight schedule. Reads Jim2 quotes with `accountManager.id = 25028` (one person, "Chevonne"), `isActive`, `lastModified > 2026-05-01`. Per quote: checks tracking table, calls `SUB | Sync Jim2 Quote to HubSpot Deal`, writes status back. This replaces the counter-based `Midnight Synchronisation` seen earlier, which looks like an older version. |
| `TRIGGER | Midnight Sync Jim2 Jobs from Jim to HubSpot` (active) | Same idea for jobs: `AccMngNo = 25028`, `Current = T`. Skips jobs already synced and finished. |
| `SUB | Sync Jim2 Quote to HubSpot Deal` (active, 45 nodes) | Gets quote details, finds or creates the HubSpot company and contacts, creates the deal, sets owner from quote comments, associates company and contacts. |
| `SUB | Sync Jim2 Job to HubSpot Deal` (active, 47 nodes) | Gets job details, reads `quoteNo`, looks for the quote deal, writes job id and job status onto it, creates the quote deal first if missing. |

This explains the audit: **"limited to one person" is the `accountManager.id` filter (25028)**, and removing it for migration means replacing that filter and the `2026-05-01` date.

### Design differences from the agreed spec
1. **Stage is not driven by Jim2 status.** New deals are created with a hardcoded stage `1185288085` in pipeline `805555820`, whatever the Jim2 status is. The status goes into a text property `jim2_quote_status`. The spec (WF06) says Jim2 status maps to the Sales Pipeline stage. Not implemented in what we have; no stage mapping node found. Confirm those two IDs against the portal.
2. **Jobs do not become their own deals.** The Job sub finds the deal by quote id and writes `jim2_job_id`, `jim2_job_status` and `amount` (job total) onto the **quote deal**. This differs from "jobs are deals with Jim2 Type = Job" in the notes. Check how the existing portal data looks (the Remove-Qs-and-Js and Convert-HS-Quote utilities show job deals with `jim2_type_quote_or_job = Job` exist).
3. **Amount is written from `totalTF`** on quote create and update. So the amount field is read by the code, even though the notes say amounts are blank. Test on real data; may be blank because of values, not code.
4. **Update path only touches `amount`** on existing quote deals (plus owner if the deal has none and account manager if empty). It does not overwrite dates, which is good, but it also does not update status or dates at all in the nightly path found in the Quote sub. The Quotes trigger compares Jim2 status with `jim2_quote_status` and updates that property only.
5. **Filter nodes that do nothing.** `Use this IF to filter specific Quote IDs` (`exists`, value 278520) and the Jobs equivalent (`exists`, 144958) use the operator `exists`, which ignores the value and passes every item. `If2` in the Quotes trigger is `equals 274999` with both outputs unconnected. Leftover test code.
6. **Job to quote link.** The Job sub reads `quoteNo` and finds the deal on `jim2_quote_id`. I could not isolate the single broken `if` named in the audit from the JSON alone. Candidates: `If2` (empty compare `'' equals ''`, always true) and `If Quote Number exists` (`exists`, rightValue 0). Needs a test run on one known job and quote (as the audit notes describe) before changing it.
7. **Error handling.** No workflow has `settings.errorWorkflow`. Failures are only written to tracking tables.
8. `mode: each` on Execute Workflow nodes in several workflows (deprecated in recent n8n).
9. The Quote sub uses a hardcoded `ship.data.id`; a quote with no `ship` relation will throw inside that Code node.

### Email logging (stream 2 in the SOW)
- `TRIGGER | New HubSpot shared Inbox message` (active, 66 nodes), `WEBHOOK | Get latest email from Contact and log to Deal` (active), `SUB | Add Inbox attachment to HS Deal` (active). Uses a HubSpot conversations webhook, reads the thread messages, extracts quote and job ids from the email, finds the deal by quote id or job id, saves the email to deal, contact and company, attaches PDFs as notes, closes the conversation, and calls the Quote or Job sync if the deal is missing. Errors go to a log table.
- **This is a real-time email-to-deal flow.** The notes said no workflow reacts to the quote inbox; this one reacts to the HubSpot **shared inbox**, not the Outlook mailbox. That may already cover most of WF17. Needs checking against the live instance and the agreed inbox (W50).
- No signature validation on either webhook (same as the earlier webhook).

### Tokens and security (action needed)
- Jim2 `client_id` and `client_secret` are literals inside the Read, Write and TRAINING token workflows. The same pair appears in read and write, and in both `/Jim_bg/` and `/Jim_bg_Training/` token calls, so **one OAuth client has read and write on both databases**. These values were also sent to this session in the export files. **Recommend rotating the Jim2 client secret and moving it to an n8n credential**; I have not printed or committed the values.
- `Get Jim2 TRAINING Write Token` (inactive) calls `/Jim_bg/token`, not `/Jim_bg_Training/`, despite its name. Check what it really issues.
- `Get Jim2 Write Token` caches tokens in a data table with a 20-minute refresh, and fetches both PROD and TRAINING tokens in one workflow. The tracking table holds live bearer tokens, so treat it as sensitive.
- Webhook paths for the HubSpot webhooks are in the exports under `existing/` and (for the first webhook) in the earlier commits. They act as URL secrets because signatures are not checked. Plan to rotate and validate when hardening.

### Company and contact subs
`Create HubSpot Company/Contact`, `Create Jim2 Company Card` (current), `Get Jim2 Card (Company/Contact) details`, `Find HubSpot Company`, `Find JIM2 Company`, `Data - Associate Contacts to single Company`, `Prep Companies for Quote / Job`, `Convert HS Quote to HS Deal`, `Get Quote Owner based on Quote Comments`, `Get Jim2 Job total`, `Get Jim2 Quote/Job details`. Not yet reviewed in detail. They support the sync above.

## HubSpot private apps (screenshots from the portal, 29 Nov 2026)
Source: four screenshots of HubSpot Settings, Legacy Apps, and the Webhooks tab of three apps. Webhook paths are shortened here on purpose (they act as URL secrets).

| App | Updated | Event subscriptions (last 30 days) | Target host and path | Matches export |
|---|---|---|---|---|
| `Jim2 n8n Integration` | 1 Sep 2026 | `deal.propertyChange` on `dealstage`: **1,663 deliveries, 1,663 errors** | `n8n.srv849869.hstgr.cloud/webhook/8027de3f...` | **No.** The create-quote/job webhook export has path `5865d9b2...`. Same old host as its sample payload. |
| `Jim2 Inbox (Conversation) > Trigger n8n` | 4 Mar 2026 | `conversation.newMessage`: 506 deliveries, 0 errors | `n8n.srv1204236.hstgr.cloud/webhook/60ae9377...` | Yes: `TRIGGER_New_HubSpot_shared_Inbox_message` |
| `Sales | Contact logged email` | 1 Sep 2026 | `contact.propertyChange` on `new_email_received` (38), `notes_last_contacted` (264), `hs_sales_email_last_replied` (1,368), `hs_last_sales_email_timestamp` (0); all 0 errors | `n8n.srv1204236.hstgr.cloud/webhook/ba02e07c...` | Yes: `WEBHOOK_Get_latest_email_from_Contact_and_log_to_Deal` |
| `Baresque Group Sites Data Bridge` | 29 Sep 2022 | Not opened | Not opened | Probably unrelated (2022, website). Confirm. |

All four show "Update available" and are legacy private apps. The `Jim2 n8n Integration` app also shows **"API support ending: in the last 90 days this app called HubSpot API versions that won't be supported after March 2027 or September 2027"**.

What this tells us (facts from the screenshots, then inference):
1. **Two n8n hosts exist.** `srv849869` (the host in the first webhook export's sample payload) and `srv1204236` (the host receiving the inbox and contact-email events with no errors). The healthy flows point at `srv1204236`, so that looks like the current instance. **Inference, to confirm:** `srv849869` is an old instance, and the exports Anicca received may come from either one. Ask which host the exports came from and whether `srv849869` is still running.
2. **The HubSpot to Jim2 creation flow is not working in the live portal.** Its webhook subscription (deal stage changes) fails on every delivery, 1,663 of 1,663, and its path does not match the exported workflow. In practice nothing is being created in Jim2 from HubSpot, which fits the SOW (out of scope) and the training-database URLs. Recommend: confirm with JJ it is not wanted, then remove the subscription (it generates roughly 55 failed calls a day).
3. **Email logging is live and healthy.** The shared-inbox flow and the contact-logged-email flow both receive events with zero errors. Treat `1-live-triggers/` email workflows as the real current behaviour, and WF17 / the email stream as repair work on these, not a new build.
4. **HubSpot API deprecation risk.** The warning is on the Jim2 integration app. **Inference:** the workflows read deal and contact data in the older v1 response shape (for example `properties.dealname.value`, `associations.associatedVids` in the create-quote webhook), which is probably what triggers it. Check which calls the app made, and plan to move these to the current API shape as part of the repair. Treat it as a deadline to design for (support ends March or September 2027), not an emergency.
5. **Email subscriptions are noisy.** `hs_sales_email_last_replied` fires 1,368 times in 30 days. The email flow takes the contact's latest email each time, so duplicates and wrong-deal logging (audit problem 6) are plausible. Event throttling on each app is 10 requests.
6. **Auth.** Each app has its own Auth tab. Not seen. Confirm which app's token the n8n credential `BAR001:Baresque Prod HubSpot (App Token)` uses, and whether the token belongs to portal 21306972 (the first webhook payload showed portal 50565685).

Open questions for Yeran / Baresque:
- Which n8n host is live (`srv1204236` vs `srv849869`), and where did the exports come from?
- Is the portal in these screenshots 21306972?
- Can the `Jim2 n8n Integration` webhook subscription be deleted?
- What is `Baresque Group Sites Data Bridge` used for?

## Still missing
Everything referenced by the supplied workflows has arrived except:
- `SUB | Create Jim2 Job` (called by the HubSpot to Jim2 webhook, `5-hubspot-to-jim2-creation/`).
- Any Outlook / Microsoft 365 quote-inbox trigger (none seen; the shared-inbox flow reads HubSpot, not Outlook).
- Any error-handler workflow (no export sets `errorWorkflow`).
- The `Create Jim2 Company Card` in the Quote webhook chain is the current one (`5-...`); the older copy is `_old`.
- Workflow IDs in callers still differ from the IDs in some exports (see section 6), so confirm which are live before re-linking.

## 1. Scope surprise: HubSpot to Jim2 creation already exists
**Confirmed (export).** A webhook builds Jim2 quotes, jobs and company cards from HubSpot deals (`quotecreate`, `jobcreate` path, `cardfilecreate`). The SOW and decisions list "creating quotes in Jim2 from HubSpot" as **out of scope**, and the design says quotes are created in Jim2 only. Needs a decision from Yeran and Baresque: leave it off, remove it, or document it. Check whether it is switched on in the live instance.

## 2. These look like test or training artefacts
- Jim2 URL path is `Jim_bg_Training` on `baresque.jim2.cloud:28443`. Likely a **training database**, not production. Confirm which Jim2 database the live sync reads.
- Webhook sample payload has `portalId 50565685`, not the Baresque portal `21306972`. The stage values it matches (`contractsent`, `qualifiedtobuy`, `1225171483`) look like another portal's stage IDs, not the Sales Pipeline stages in the design. Confirm which portal the app and token belong to.
- HubSpot credential is named `BAR001:Baresque Prod HubSpot (App Token)` (id `ewpnzjcPxZc2v2Jb`). Confirm that token belongs to portal 21306972.
- All exports are `active: false`. Which of these are live on the instance is unknown.

## 3. Midnight Synchronisation (older workflow, now in `7-superseded/`) does not do what the spec assumes
*Superseded by the active Quotes and Jobs triggers in `1-live-triggers/`; see the later sections. Kept because it may still be live on the instance.*
**Confirmed (export).**
- It does **not** use a `lastModified` filter. It reads a counter (`Last_Quote_ID_Synchronised` in data table `Midnight Tracking Details`), adds 1, syncs that one quote number, saves it, and loops back while the number is `< 278550` (hardcoded in node `If`).
  - Effects: quotes that already exist are never re-read, so **updates to existing quotes do not sync**; new quotes are picked up only up to 278550, then nothing; a gap or failed number needs a look at how the sub-workflow handles it.
- Schedule node has an empty interval (`{}`). Whether that is midnight depends on n8n defaults. Verify on the instance, do not assume.
- `Set current Jim2 Current JobID` is orphaned (not connected). The tracker has a `Last_Job_ID_Synchronised` column but no job sync is in this workflow.
- No error handling, no run log, no `errorWorkflow` setting.
- The "one-person" condition and BDM/brand filters are not in this file. Later batch: it is the `accountManager.id = 25028` filter in the active Quotes trigger.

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
