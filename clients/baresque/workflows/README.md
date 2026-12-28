# Baresque v2 workflows (batch 1: Jim2 quote and job sync, tidy)

Status: **validated, not run.** Nothing here has been imported or executed on the instance. All files ship `"active": false`.
Originals are untouched in `../existing/`. Findings behind every change: `../EXISTING_BUILD_FINDINGS.md`.

## Import order (n8n: Workflows > Import from file, or paste the JSON onto an empty canvas)
Import onto an **empty** canvas each time. Importing onto a canvas with nodes appends and suffixes names.
1. `baresque__jim2-quote-details__v2.json`
2. `baresque__jim2-job-details__v2.json`
3. `baresque__jim2-job-total__v2.json`
4. `baresque__jim2-quote-owner-from-comments__v2.json`
5. `baresque__hs-convert-quote-to-job-deal__v2.json`
6. `baresque__jim2-quote-sync-worker__v2.json`
7. `baresque__jim2-job-sync-worker__v2.json`
8. `baresque__quote-email-worker__v2.json`
9. `baresque__jim2-quote-sync-dispatcher__v2.json`
10. `baresque__jim2-job-sync-dispatcher__v2.json`

11. `baresque__quote-email-trigger__v2.json` (import after the email worker; it calls it)

All names end in `(v2)`, so they sit next to the live workflows without clashing.

## Manual steps after import
1. **Jim2 token.** Helpers 1 to 4 and both dispatchers have a node `Get Jim2 Read Token` that calls the **existing live** workflow `Get Jim2 Read Token` (id kept, it should show already). This is the method the live sync uses and it is proven (tested 7 Dec). No new credential is needed. The old token workflow still holds the old secret, so do not change that secret yet. `alt-oauth2-credential/` has copies that use an n8n OAuth2 credential instead, for later (that version returned 403 on 7 Dec and has not been fixed).
2. **HubSpot credential.** Nodes use `BAR001:Baresque Prod HubSpot (App Token)`. Open each HubSpot node and confirm no "not connected" warning remains.
3. **Sub-workflow pickers.** Each Execute Workflow node that calls a v2 workflow shows `PICK_AFTER_IMPORT`. Pick the matching `(v2)` workflow:
   - Quote worker: `Get Jim2 Quote`, `Get Quote Comments and BD`. `Get Account Manager Card`, `Find or Create HubSpot Company` and `Match Contact on Jim2 Company Card` call existing live workflows (ids kept).
   - Job worker: `Get Jim2 Job`, `Sync Quote to HubSpot (creates the deal)`, `Convert Quote Deal to Job Deal`. `Get Jim2 Job Total` is already set to the job total workflow (id `PiGxcqz9eRRCTHWJ`, see the note below).
   - Email worker: `Sync Quote to HubSpot`, `Sync Job to HubSpot`. Its `Save Attachments to Deal` calls the existing live helper (id kept).
   - Dispatchers: `Sync Quote to HubSpot`, `Sync Job to HubSpot`.
   - `Find or Create HubSpot Company` and `Match Contact on Jim2 Company Card` call the **existing live** helpers (IDs kept). Leave them.
4. **Error workflow.** Settings > Error Workflow = the existing shared error handler, on **every** one of the 10 workflows.
5. **Data tables.** The dispatchers use the existing tables `Jim2 HubSpot Quote Sync Trackng` and `Jim2 to HS Job Sync Tracking`, and the worker's `Midnight Sync Tracking Errors`. Confirm each table shows after import.
6. **Settings node** (in each dispatcher; the quote one also has `stageMap`, `stageWriteMode`): check `accountManagerId`, `accountManagerInitials`, `modifiedSince`, `dealPipelineId`, `dealStageId`, `updateStatusProperty`. `dealStageId` is `1185288085` (Prospect), the same stage the live sync uses. `1185288086` is Booked.
7. Publish the helpers and workers first, the dispatchers last. **Do not publish the v2 dispatchers while the live midnight triggers are still on.** Switch the live ones off on cutover day.

## What changed (and what did not)
Same: nightly at midnight Sydney, same Jim2 filters (account manager 25028, quotes changed since 2026-05-01, `Current` jobs), same deal creation fields, same owner and amount rules, same HubSpot properties, same tracking tables, same live company and contact helpers.

Changed on purpose (all listed so you can veto):
| # | Change | Why |
|---|---|---|
| 1 | Jim2 secrets removed from workflows; auth by n8n credential. Read token workflow and write/training token workflows are not used | Plaintext secret in 4 workflows; sync never writes to Jim2 |
| 2 | Scratch data-table rows used as variables are gone (`Associated_Company_Jim2_ID`, `Associated_Jim2_Quote_ID`) | Shared row = race risk; same values passed directly |
| 3 | Quote dispatcher rewritten: the old "already synced?" lookup filtered on a missing column and could never match, so every quote was resynced and the status branch never ran | Intended logic: sync every in-scope quote (worker is safe to re-run), then copy status when it differs |
| 4 | **New write:** the quote dispatcher copies the Jim2 status into the deal text property `jim2_quote_status` when it changed (`updateStatusProperty` in Settings). Set to `false` to stop | The old design intended this but it never ran |
| 5 | Job dispatcher: the skip test was inverted. Now a job is skipped only when logged SYNC_SUCCESS **and** Jim2 status FINISH. Failed or open jobs retry | Old logic skipped failed jobs forever and resynced successful ones |
| 6 | Job worker: jobs with **no quote number** return `NO_SYNC / NO_QUOTE_NUMBER` instead of running a search with an empty value that errored and could create a deal with no quote id | Old path was broken |
| 7 | Job worker: owner check no longer throws when the quote deal has just been created (`results?.[0]`) | Old check failed on brand-new quote deals, marking the job ERROR |
| 8 | Stage and pipeline IDs come from `Settings`, not hardcoded in the workers | One place to change; stage `1185288085` (Prospect), as the live sync |
| 9 | Dead nodes removed: filters that passed everything (`278520`, `144958`, `274999`), empty IFs, orphan nodes, manual test branches, hardcoded test job `144504` | Cleanup |
| 10 | Company id read from the quote no longer crashes when the quote has no `ship` card; clear error when it has no customer | Robustness |
| 11 | Execute Workflow `mode: each` replaced by a one-at-a-time loop | Deprecated, hangs on multiple items in recent n8n |
| 12 | Jim2 calls retry (reads only); HubSpot creates never retry | House rules |
| 13 | **New: deal stage follows the Jim2 quote status** (decided 3 and 7 Dec). Mapping in `Settings.stageMap`: Prospect, Booked, Sent, Estimate, Est. Comp. and ACCEPTED map to the stage of the same name; REJECTED and CANCEL go to Closed Lost; Fishing goes to Booked | Design: stages are set by Jim2 |
| 14 | n8n **never sets Closed Won or Finished**, and never moves a deal that has a job (`jim2_job_id`) or sits in Closed Won, Finished or Closed Lost | A HubSpot workflow moves the deal to Closed Won when the job is linked; sales or n8n set Closed Lost |
| 15 | The quote feed no longer filters on `isActive` (it hid ACCEPTED, REJECTED and CANCEL quotes). Finished quotes **update an existing deal only and never create one** | Otherwise the first run would create deals for every old rejected quote. History belongs to the migration run |
| 16 | New deals are created at the stage matching the Jim2 status (fallback Prospect) | Stage follows status from day one |
| 18 | **New: quote email worker.** Takes a HubSpot inbox thread, reads the latest email, takes `Q#` or `J#` from the subject, creates the deal through the quote or job sync if it is missing | Deal appears when the email arrives (the live flow does this too; v2 uses the v2 workers) |
| 19 | **Contacts come from the To address only** (decided 3 Dec). CC and Baresque addresses are ignored. Every external To address is found or **created** in HubSpot and linked to the deal | Workshop 2: contact = To, CC = Baresque team |
| 20 | The email is logged **once** (not three copies) and linked to the deal, the company and each contact. Subject suffix `** SAVED TO DEAL **` kept (set `emailSubjectSuffix` to blank to drop) | Less duplicate logging |
| 21 | A thread that is already closed is skipped, and the thread is closed only after everything succeeded. Problems go to the `ERROR TRACKING` table and the thread stays open | Safe to re-run, nothing lost silently |
| 22 | Account manager initials `CHEV.JACK` moved from the call into `Settings` | One place to change |
| 23 | **Prepare input nodes removed** in front of the quote details, job details and convert helpers. The helpers now read the caller's own field names. One stays: the one in front of the comments helper, because at that point the worker is holding a HubSpot response, not the quote number | Fewer nodes, same behaviour |
| 24 | **All account managers.** `Settings.accountManagerId` is `null`, so the quote and job feeds no longer filter on one person | The live sync was limited to account manager 25028 |
| 25 | **Blank account manager = not set.** `accountManagerInitials` is blank, so n8n no longer writes `CHEV.JACK` on every deal. The worker then reads the BD name from the quote comments, and writes `jim2_account_manager` only when a value was supplied | Otherwise every deal would be labelled with one person |
| 26 | Start date: `modifiedSince` is a fixed date (as before). Set it to `null` to use `lookbackDays` (default 3), a rolling window for the nightly run | After the first full load the nightly run only needs recent changes |
| 27 | **Account manager per quote.** The quote worker looks up the quote's own account manager card and writes its `cardCode` (e.g. `CHEV.JACK`) to `jim2_account_manager`. A value passed in still wins. One extra read per quote (the live card helper `Get Jim2 Card (Company) details`, id kept) | Needed now that every manager is synced. Field confirmed on card 25028 on 7 Dec |
| 28 | **Comments and BD name are always read for a new deal.** Before, they were skipped whenever an account manager was passed in, so deals created by the nightly run never got `jim2_quote_comments` or `jim2_quote_bd` | Properties pushed across |
| 29 | **A deal amount of 0 counts as blank.** The worker fills the amount from Jim2's `totalTF` when the deal's amount is blank or 0 and Jim2 now has a real total. A non-zero amount is left alone | Many quotes are created unpriced (total 0) and priced later; the old check only filled a truly blank amount, so those deals stayed at 0 |
| 30 | The dispatchers drop the long text fields (terms and conditions, notes, addresses) from each quote or job in the list | Each quote is about 7 KB, nearly all terms and conditions; across every manager this would be tens of MB |
| 31 | **New email trigger.** A webhook receives HubSpot's `conversation.newMessage` events and calls the email worker once per thread. It answers HubSpot immediately, accepts only that event type, ignores non-numeric thread ids and removes duplicate threads | Real-time quote email to deal; replaces the old inbox workflow at cutover |
| 32 | **The webhook has no login** (your choice, option a). HubSpot legacy app webhooks cannot send a secret header, so the only secret is the URL path. This one is a **new random path**, not the old one (the old path is in git history) | Validator reports `webhook-no-auth`: accepted on purpose |
| 17 | **`stageWriteMode` ships as `'log'`**: the run log records `STAGE_WOULD_MOVE` with the planned move and nothing moves. Change to `'write'` after review | About 3,000 deals could move on the first run |

Not done in this batch (still live and untouched): `Create HubSpot Company`, `Create HubSpot Contact`, `Find HubSpot Company`, `Data - Associate Contacts to single Company`, the Jim2 card detail helpers and the old read token workflow. They use shared counter and scratch tables and still call the old token workflow, so they need their own careful pass. Also not done: email logging, the HubSpot to Jim2 creation flow (leave off), manual data fixes.

## Test plan (run from the trigger, in a copy, one known quote and job)
1. Each helper standalone: pin one input item on `Start`: `Jim2 Quote ID` for the quote helper, `Jim2 Job ID` for the job helper and `Jim2 Quote ID` for the owner helper (`jim2Id` still works on the quote and job helpers). The job total helper takes `jim2Id`. Confirm the output matches the old helper for the same id.
2. Quote worker standalone: pin `{ "Jim2 Quote ID": <known quote>, "Account Manager": "CHEV.JACK", "Deal Pipeline ID": "805555820", "Deal Stage ID": "1185288085" }`. Run twice. Expect one deal, not two (second run returns `NO_SYNC / DEAL_EXISTS` or fills a blank amount).
3. Job worker standalone: pin `{ "Jim2 Job ID": <known job>, "Jim2 Account Manager": "CHEV.JACK", "Deal Pipeline ID": "805555820", "Deal Stage ID": "1185288085" }`. Check job id, status, total and deal name `Company - Quote / Job`. Also try a job with no quote number (expect `NO_SYNC`).
4. Dispatchers: manual run with `modifiedSince` set to yesterday so only a few records run. Check the log tables (one row per record, statuses sensible), and that a deliberately failing record is logged ERROR while the rest finish.
5. **Stage check (log-only):** after a manual run, filter the quote run log (`Jim2 HubSpot Quote Sync Trackng`) on `syncSubStatus` = `STAGE_WOULD_MOVE`. Read the notes (`stage <from> -> <to> (Jim2 <status>)`) for 10 or 20 deals and confirm each is right. Also look at `UNMAPPED_STATUS`, `NO_DEAL` and `STAGE_UNCHANGED` rows. Only then set `stageWriteMode` to `'write'`, run again on a few quotes (set `modifiedSince` to yesterday), and check the deals in HubSpot.
6. **Email worker standalone:** pin `{ "threadId": "<a test thread id>" }` on `Start` (use a thread from a test email with a `Q#` number, a Baresque person in CC and a test address in To). Check: one deal, the To address linked as a contact, the CC person not linked, one email record on the deal, company and contact, the thread closed. Run it again on the same thread and expect `SKIPPED_CLOSED`.
7. **Email trigger test (before cutover):** in `Manual run (pinned test)` pin one item `{ "body": [ { "subscriptionType": "conversation.newMessage", "objectId": <a TEST thread id>, "portalId": 21306972 } ] }` and run from that node. The email worker should log the email, link the contact and close the thread. Then pin the same item again: expect the worker's `SKIPPED_CLOSED`.
8. Compare against the live sync for the same quote: deal count, amount, owner, associations, `jim2_*` properties.
9. Only then switch the live midnight triggers off and publish the v2 dispatchers.

## Jim2 auth: main files and alternative
The main files in this folder use the live token workflow. `alt-oauth2-credential/` holds the six Jim2-calling files in an OAuth2-credential version. It got a 403 from Jim2 on 7 Dec; the cause (scope, body or header, client) was not found. Do not import it unless you are working on that.

## Job total workflow: edited in place (7 Dec)
`baresque__jim2-job-total__v2.json` is the version edited directly in n8n (workflow id `PiGxcqz9eRRCTHWJ`, name `BAR001:Baresque | SUB | Get Jim2 Job total`, no `(v2)` in the name). It replaced the live helper **in place**, so the old live job sync and the v2 job worker both call the same workflow. It keeps the old input style (a defined field `jim2Id`, not passthrough), so callers must pass `jim2Id` as a mapped input. The job worker now does that, and its `Prepare input: Job Total` step is gone. The validator reports `trigger-zero-field-schema` on it: accepted on purpose, the trigger does define `jim2Id`.

## Before pushing everything (all account managers)
- The quote feed still starts at `modifiedSince` = 2026-05-01. Removing the account manager filter makes the first run much bigger (every manager's quotes since that date), and each quote makes several Jim2 and HubSpot calls. Keep `stageWriteMode` on `'log'` for that first run.
- Open quotes without a deal will be created for every manager. Finished quotes (ACCEPTED, REJECTED, CANCEL) only update existing deals.
- After the first full run, set `modifiedSince` to `null` so the nightly run uses the rolling window.

## Email trigger cutover (the old inbox workflow can keep running until you do this)
1. Publish `Quote Email from HubSpot Inbox (v2)` (it has a different URL from the old workflow, so both can be published).
2. Open its `Webhook` node and copy the **Production URL**.
3. In HubSpot: Settings > Legacy apps > `Jim2 Inbox (Conversation) > Trigger n8n` > Webhooks tab > Target URL: paste the new URL and save.
4. Send one real test email to the quote inbox. Confirm one deal, the To contact linked, one email record, thread closed.
5. Unpublish the old `BAR001:Baresque | TRIGGER | New HubSpot shared Inbox message`. Do not delete it yet.
6. Treat the new URL like a password. If it leaks, change the path in the `Webhook` node and update the HubSpot Target URL.

## Batch 1b: company and contact helpers, tidied in place (8 Dec)
These six files keep the **live workflow names, IDs and inputs/outputs**. Paste each over the existing workflow: open the live one, Ctrl+A, Delete, paste, save. Do not create new workflows, so the callers keep working. Files: `jim2-card-company-details`, `jim2-card-contact-details`, `hs-find-company`, `hs-create-company`, `hs-create-contact`, `hs-associate-contacts-single-company`.

| # | Change | Why |
|---|---|---|
| 33 | Creating a company no longer creates its contacts in bulk | Contacts are created only when a quote email names them |
| 34 | Company match order: Jim2 ID, then ABN, then legal name, then name | Most reliable identifier first |
| 35 | Several matches: the first is used. Ambiguous ABN/legal-name/name matches are logged | Agreed rule; weak matches stay visible |
| 36 | Contact helper splits `25028-1`, no counter table or probing; finds by Jim2 ID, then email, then creates | Simpler and cheaper |
| 37 | Associate-contacts helper now returns `matched_hs_contact_id` (the old one never returned it) | Quote worker's "Contact ID (matched on card)" now reads it |

Also changed: `jim2-quote-sync-worker__v2` node "Contact ID (matched on card)" reads `matched_hs_contact_id`. Re-paste that worker too.
Validator: each helper reports `trigger-zero-field-schema` on its Start node, accepted (defined fields, as the live ones).

| 38 | Quote worker: an existing deal's amount is updated whenever the Jim2 total is above 0 and differs from HubSpot (previously only when HubSpot was blank or 0) | Agreed 8 Dec: revised Jim2 totals overwrite HubSpot |

## Quote worker: brand, second tender, project name, designer (8 Dec)
| # | Change | Why |
|---|---|---|
| 39 | New Code node "Deal Jim2 Properties" with `BRAND_MAP` (Jim2 branch code to HubSpot Business Unit option). Mapped: BF, BIP, BT = Baresque Group (`0`), BG = B+G (`344677`). Others leave the brand unchanged. | Brand on the deal. Add JARV/func./Zintra codes when known |
| 40 | Deal properties `hs_all_assigned_business_unit_ids`, `second_tender_flag` (true when Priority is "2nd tenderer", else false) and `project_name` (Jim2 ItemDesc, when not blank) are written on new and existing deals | Agreed 8 Dec. The Business Units property may be refused by the API: check the first test. |
| 41 | Designer: the quote's `from` card goes through the Create HubSpot Company helper and is linked to the deal with the "Designer" label (ID 25, Company to Deal) | Designer company. A failure here does not stop the sync. |
Set Deal Amount now reads the deal ID by node name, since the new steps sit in front of it.

## WF08: HubSpot expected close date to Jim2 (new, 8 Dec)
File: `baresque__hs-close-date-to-jim2__v1.json`. Workflow name `BAR001:Baresque | WF08 | HubSpot Close Date to Jim2 Required Date`, folder `01 Jim2 to HubSpot sync`. Not part of the import order above: import it last, after the quote details workflow exists.
- Nightly (02:15 Sydney) or by hand. Finds Sales Pipeline deals with a `jim2_quote_id` and a `closedate`, edited in the last 26 hours, excluding Closed Won, Finished and Closed Lost.
- Compares HubSpot `closedate` (as a calendar day in Australia/Sydney) with the quote's `DateReq`. Writes only when they differ, by PATCH. HubSpot wins (W23 default). Nothing else is written to Jim2.
- **W24 confirmed 8 Dec:** the user ran it on the instance; the PATCH body (`type: "Quote"`) works and Jim2 accepts the `DateReq` write. Failures go to ERROR TRACKING.
- Manual: open `Get Jim2 Quote` and pick the quote details (v2) workflow (`PICK_AFTER_IMPORT`); set the error workflow; confirm the portal time zone in `Settings`.
- Validator: 0 errors. Warnings accepted: `fanout-side-effect` (the loop runs one deal at a time) and `no-error-workflow` (set after import).

## Contact reply email to deal (new v2, 8 Dec)
File: `baresque__contact-reply-email-link__v2.json`. Name `BAR001:Baresque | WEBHOOK | Link contact reply email to Deal (v2)`, folder `02 Email logging`. Replaces `WEBHOOK | Get latest email from Contact and log to Deal`.
| # | Change | Why |
|---|---|---|
| 42 | Reads the contact IDs from the HubSpot event. The old one ignored the event and always read one hard-coded contact (`198846453916`) | It was logging that one contact's latest email on every event |
| 43 | Finds the contact's latest email with one sorted search, reads Q#/J# from the subject, finds the deal, and **links the existing email record to the deal** (default association). The old one created a copy with the legacy engagement call | No duplicate emails; replies already in HubSpot are reused |
| 44 | Errors go to ERROR TRACKING; new random webhook path | Visible failures; the old path stays in git history |
Cutover: import, copy the Production URL into the HubSpot legacy app `Sales | Contact logged email` (target URL), test with one contact reply, then deactivate the old workflow (do not delete). Validator: `webhook-no-auth` is accepted (legacy apps cannot send a header); `fanout-side-effect` is expected (one contact at a time).
The attachment helper (`SUB | Add Inbox attachment to HS Deal`) is unchanged and still called by the email worker.

| 45 | `stageMap.fishing` now points at the HubSpot **Fishing** stage `1185288084` (was Booked). The stage exists with 344 deals. Log review on 8 Dec showed 109 planned moves out of Fishing; these now stay put | Decided 8 Dec (option A) |

## Helpers are create-only (8 Dec, from the 8 Dec sync call)
| # | Change | Why |
|---|---|---|
| 46 | `Create HubSpot Company`: an existing company is returned as it is, nothing is written. A new company is created with its address, Jim2 ID, legal name and ABN in one call. The "Update Company with Jim2 Details" step is gone | Jim2 must not overwrite the cleaned HubSpot data. Side effect: a company matched by ABN or name keeps a blank `jim2_id`, so it is matched by ABN or name again next time |
| 47 | `Create HubSpot Contact` and `Data - Associate Contacts to single Company`: an existing contact (found by Jim2 ID or email) is returned as it is. The step that wrote the Jim2 IDs on it is gone. New contacts are still created with their Jim2 IDs. Linking the contact to the company is unchanged | Same rule |
Paste over the live workflows as before (Ctrl+A, Delete, paste, save). Names and IDs are unchanged. Validator: `trigger-zero-field-schema` on Start is accepted (defined fields).

## Fishing quotes are skipped (8 Dec, from the 8 Dec sync call)
| # | Change | Why |
|---|---|---|
| 48 | Quote dispatcher: new `Settings.skipStatuses: ['fishing']`. `Parse Quotes` drops those quotes before the loop, so no deal is created and no existing deal is touched. `stageMap.fishing` is removed | Fishing belongs in leads, not deals. The 344 existing Fishing deals are being converted to leads separately (Yeran, JJ's request) |
| 49 | Quote worker: new `Status never pushed? (Fishing)` check after `Get Jim2 Quote` returns `NO_SYNC` / `SKIPPED_STATUS` without creating a deal. Covers a Fishing quote arriving through the quote email | Same rule on the email path |
To allow Fishing again: remove `'fishing'` from `skipStatuses`, re-add it to `stageMap`, and change the worker check. Lee is confirming with JJ how Fishing is handled in Jim2 from now on.

| 50 | Quote worker: `Find Company by Jim2 ID` now looks the company up by the HubSpot ID the company helper returned (`HSCompanyID`), not by the `jim2_id` property. The node name is unchanged. Needed because the helper no longer writes a Jim2 ID onto a company it matched by ABN or name, so a `jim2_id` search would find nothing and the deal would not be created | Follow-on fix to change 46 (create-only helpers), 28 Dec |
