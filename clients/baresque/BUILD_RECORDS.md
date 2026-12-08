# Baresque build records

Resolved IDs and instance facts for this client only. An export in `existing/` wins over anything here.

| Item | Value | Source |
|---|---|---|
| HubSpot portal | 21306972 | Yeran, 30 Nov |
| Sales Pipeline ID | 805555820 | Yeran, 30 Nov (matches live export) |
| New quote deal stage ID | 1185288085 (Prospect) | HubSpot stage list, 3 Dec. 1185288086 is Booked |
| HubSpot credential | `BAR001:Baresque Prod HubSpot (App Token)` (`hubspotAppToken`) | live exports |
| Jim2 credential | `BAR001:Baresque Jim2 (OAuth2 client credentials)` (`oAuth2Api`), **to be created or picked** | placeholder |
| Jim2 base URL | `https://baresque.jim2.cloud:28443/Jim_bg/api/v1/` (reads); token `.../Jim_bg/token`, scope `view` | live exports |
| Data table: quote run log | `Jim2 HubSpot Quote Sync Trackng` (`1JOiHTbDtfbQtgu9`) | live export |
| Data table: job run log | `Jim2 to HS Job Sync Tracking` (`q9xRNSfCNKOM3eRt`) | live export |
| Data table: worker errors | `Midnight Sync Tracking Errors` (`O6KAnrHWmeiU95nK`) | live export |
| Live helper kept: Create HubSpot Company | `fg9pEC8k7f7WTcFG` | live export |
| Live helper kept: Data - Associate Contacts to single Company | `yGR21ub9alhhAliG` | live export |
| n8n host (live) | `n8n.srv1204236.hstgr.cloud` (inferred from webhook health) | portal screenshots |
| Error handler | exists on instance; ID set by hand on each workflow | Yeran, 30 Nov |

## Open items
- Stage default is Prospect (1185288085); becomes the fallback once stage follows Jim2 status.
- Create the Jim2 OAuth2 credential; rotate the old Jim2 client secret.
- Which account manager(s) beyond `25028` for go-live and migration.
- Batch 1b: company and contact helpers, email logging, manual data fixes.

## Decisions (Yeran, 3 Dec 2026)
| Decision | Detail | Effect on the build |
|---|---|---|
| Contact is the **To address** of the quote email (not the Jim2 `attn` name) | Matches workshop 2. CC is the Baresque team. | Contact association stays in the email flow only. The nightly sync does not guess a contact. Email flow to be changed to use To addresses only and to ignore CC and internal domains. |
| Deal stage **follows the Jim2 status** automatically | Matches the design. Stages are set by Jim2. | New fix in batch 2: Jim2 status to HubSpot stage mapping, written by n8n. Needs the status strings, the stage IDs, and a rule for Closed Lost set in HubSpot. |

### Open questions from these decisions
- HubSpot Sales Pipeline stage IDs for Prospect, Booked, Sent, Estimate, Est. Comp., ACCEPTED, Closed Won, Finish (if approved, W49), Closed Lost.
- The real Jim2 quote status strings (read from the API, not assumed).
- If sales marks a deal Closed Lost in HubSpot, should n8n leave it there? (Recommended: yes.)
- Internal email domains beyond `@baresque.com.au` (Botton + Gardiner, Func, Zintra).
- Several external To addresses: associate all, or the first only?
- Create a HubSpot contact when the To address is not found, or only associate existing contacts?

## HubSpot Sales Pipeline stages (portal 21306972, pipeline 805555820), from the stage list on 3 Dec 2026
| Stage | Stage ID | Probability | Deals | Notes |
|---|---|---|---|---|
| Prospect | 1185288085 | 40% | 2,034 | First stage. Where the live sync puts every new quote. 1 logic rule |
| Booked | 1185288086 | 60% | 50 | 1 logic rule |
| Sent | 1185288088 | 90% | 704 | 1 logic rule |
| Estimate | 1333718182 | 20% | 3 | |
| Est. Comp. | 1333718183 | 20% | 2 | |
| ACCEPTED | 1333718184 | 20% | 3 | |
| Closed Won | 1185288089 | Won 100% | 266 | |
| Finished | 1505244321 | Won 100% | 0 | Toggle looks switched off. Pending W49 (JJ) |
| Closed Lost | 1185288090 | Lost 0% | 4 | |

Total about 3,066 deals. Moving stages in bulk may trigger HubSpot workflows or the "logic rules": check before switching on.

## More decisions (Yeran, 3 Dec 2026)
- Closed Lost set in HubSpot is never overwritten by n8n.
- Several external To addresses: associate all.
- Missing To contact: create it.
- Other internal email domains: not handled (keep the `@baresque.com.au` filter).
- Stage default for new quote deals stays Prospect (1185288085) until stage-from-status replaces it.

## Jim2 quote status to HubSpot stage (proposed, from the Jim2 Status dropdown, 7 Dec 2026)
Jim2 quote statuses: ACCEPTED, Booked, CANCEL, Est. Comp., Estimate, Fishing, Prospect, REJECTED, Sent. Match case-insensitively, ignoring spaces and the full stop.

| Jim2 status | HubSpot stage | Stage ID | Status of this line |
|---|---|---|---|
| Prospect | Prospect | 1185288085 | Matches by name |
| Booked | Booked | 1185288086 | Matches by name |
| Sent | Sent | 1185288088 | Matches by name |
| Estimate | Estimate | 1333718182 | Matches by name |
| Est. Comp. | Est. Comp. | 1333718183 | Matches by name |
| ACCEPTED | ACCEPTED | 1333718184 | Matches by name |
| REJECTED | Closed Lost | 1185288090 | Proposed |
| CANCEL | Closed Lost | 1185288090 | Proposed, to confirm |
| Fishing | Fishing | 1185288084 | Decided 8 Dec: matches by name (HubSpot has the stage, 344 deals) |
| (job exists for the quote) | Closed Won | 1185288089 | Per workshop 1 and WF07 |
| (Jim2 job status FINISH) | Finished | 1505244321 | Only if the stage is switched on (W49); otherwise stay Closed Won |

Note: the nightly feed filters `isActive`, which excludes CANCEL, REJECTED and ACCEPTED quotes. Stage-from-status needs those quotes in the feed, so that filter has to change.

## Answers (Yeran, 7 Dec 2026)
- No HubSpot workflow fires on a stage change, so a bulk stage update will not message anyone.
- The contact comes from the To address.

## Stage mapping decisions (Yeran, 7 Dec 2026)
- Fishing maps to the HubSpot Fishing stage (1185288084), decided 8 Dec. Earlier note said Booked.
- CANCEL maps to Closed Lost (like REJECTED).
- Today deals reach Closed Won by a **HubSpot workflow** when the Jim2 quote is converted to a job and linked to the deal. n8n must not set Closed Won or fight that workflow. Who moves deals to Sent today is still not known.
- Finished (ACCEPTED, REJECTED, CANCEL) quotes are included in the nightly read.
- Built into the v2 quote dispatcher with `stageWriteMode: 'log'`. Not yet imported or run.

## Email worker (built 7 Dec 2026, not run)
- New: `baresque__quote-email-worker__v2.json`. Needs a trigger that passes `{ "threadId": ... }`.
- **Open decision:** the live inbox webhook has no authentication, and HubSpot's legacy app webhooks cannot send a header, so a webhook node with header auth would reject HubSpot. The repo rule requires authentication on every webhook. Options: (a) keep the unauthenticated webhook with the long unguessable path and accept it, (b) poll HubSpot every minute or two instead of using a webhook, (c) a HubSpot workflow "Send a webhook" action (can send a header, needs Operations Hub Professional or higher).
- HubSpot may not mark recipients as To or CC. The worker falls back to all external recipients and says so in its result. To be checked on a real message.
- The email record is created through the HubSpot v3 emails API and linked with the default-association endpoint (no association type IDs). Property names `hs_email_*` and endpoints are from memory of the HubSpot docs: check on the first test run.

## Instance facts (from a test run, 7 Dec 2026)
- n8n **2.0.2, self-hosted**. HTTP Request node version 4.3 confirmed on this instance.
- First test of helper 1 (`Get Jim2 Quote`) with the OAuth2 credential: **403 Not Authorised** from Jim2 (JSON:API error body). Fallback built in `workflows/fallback-live-token/`.

## Test result and real Jim2 data (7 Dec 2026)
- Helper 1 with the live token workflow: **works**. The token workflow returns `access_token`, `refresh_token`, `token_type` "Bearer", `expires_in` 1200 (20 minutes). OAuth2-credential version: 403, parked in `alt-oauth2-credential/`. Main files now use the live token workflow.
- Real quote (id 285885, created that day) shows:
  - `relationships.accountManager` **is returned** (card id 25028, the id the sync filters on). So Account Manager is available from the API, unlike the SOW says. Mapping this id to a HubSpot owner is now possible.
  - `BranchCode` is `BT` and `SubBranchCode` `NSW`: the branch field that identifies the brand. The code-to-brand list is needed.
  - `customer` and `from` are card ids (contractor and designer), and `ship` too.
  - `totalTF` and `totalTP` are **0** although the quote has two stock lines. It may just be unpriced lines on a brand-new quote. To check on an older priced quote. If it stays 0 on priced quotes, the deal amount has to be summed from the stock lines (as the job total does).
  - `Priority` is "Normal" and `Type` "Normal", yet the cover comment says "2nd tenderer". So the second-tender flag is not reliably in Priority: the source of the split-tender flag needs confirming with Selina.
  - Comments carry the history of status changes (status, who, when) as well as the email text. The "BD = Name" line the owner helper looks for was not in this quote's comments (the name appears as "Hi <name>").
  - The project name is `ItemDesc` here ("project" candidate field, matches the description of the quote).

## Job total updated in place (7 Dec 2026)
- Yeran replaced the live `Get Jim2 Job total` (id `PiGxcqz9eRRCTHWJ`) with the v2 logic directly in n8n: token from the live token workflow, trigger with a defined `jim2Id`, active, tags SYNC / SUB / KEEP.
- Compatible with the old live job sync (same input `jim2Id`, same output `total` and `itemCount`). That live sync now runs on the updated helper: check the next midnight run.
- Repo: `baresque__jim2-job-total__v2.json` is that workflow; `baresque__jim2-job-sync-worker__v2.json` calls it with a mapped `jim2Id`.

## Rebuilt to cover every account manager (7 Dec 2026)
- Decision (Yeran): the live sync only pushed one account manager; the rebuild pushes everything. `accountManagerId` is now `null` in both dispatchers.
- `accountManagerInitials` blank: the old value `CHEV.JACK` was written to `jim2_account_manager` on every deal.
- Open questions: (1) how does a deal get its HubSpot owner today (workflow on `jim2_account_manager`, on the BD name, or by hand)? n8n never sets the owner. If an automation depends on `jim2_account_manager`, it will not fire for other managers' deals. (2) the Jim2 card field that holds a manager's initials (card 25028), so the worker can set `jim2_account_manager` per quote from `relationships.accountManager`. (3) the migration cutoff date for `modifiedSince`.
- Prepare input nodes removed for the quote details, job details and convert helpers. The comments helper keeps its Prepare node.

## Answers (Yeran, 7 Dec 2026, later)
- HubSpot owner assignment is handled in HubSpot. n8n does not set the owner.
- Migration cutoff date: to be decided later. `modifiedSince` stays at 2026-05-01 for now and the first full load is not being run yet.
- Still wanted: the field name (not the values) on Jim2 card 25028 that holds the account manager's initials. Run the live helper `Get Jim2 Card (Company) details` with `jim2Id` = 25028 and read the node `Get Jim2 Card details - HTTP Request`.

## Account manager per quote (7 Dec 2026)
- Jim2 card 25028 (an account manager) has `cardCode` = `CHEV.JACK`. So a manager's initials are the `cardCode` of the card in `relationships.accountManager` on the quote.
- Quote worker now looks it up (live helper `Get Jim2 Card (Company) details`, id `BcJWPbzXPs8uj5UI`, input `jim2Id`) and writes it to `jim2_account_manager`. Blank if the quote has no account manager or the card has no code.
- Bug caught in testing the wiring: a duplicated connection into `Create Deal` (could have run it twice). Removed; every workflow scanned, none remain.

## Jim2 filter syntax (learned 7 Dec 2026, from a 500 error)
- Operator filters put the value **straight after** the operator, with no `=`: `filter[lastModified][-gt]2026-05-01T00:00:00`, `filter[accountManager.id][-eq]25028`, `filter[AccMngNo][-eq]25028`.
- Plain equality uses `=`: `filter[Current]=T`, `filter[isActive]=T`.
- With an `=` after an operator Jim2 reads `lastModified][-gt` as a field name and answers `500 Unknown filter field`. My first v2 dispatchers had this mistake. Fixed in both dispatchers (main and `alt-oauth2-credential/`); no operator filter with `=` remains in the repo.

## What the first real quote list showed (7 Dec 2026, filter test: manager 25028, changed since 1 Dec)
- The hard-typed filter `filter[accountManager.id][-eq]25028&filter[lastModified][-gt]2026-12-01T00:00:00` works; about 40 quotes came back, no paging links at the end of the body. Whether Jim2 caps the list size is not known.
- **Correction:** I said earlier that Priority is not a reliable second-tender flag. It is: `Priority` = `2nd tenderer` appears on several quotes (others `Normal`, `Urgent`). The quote I looked at first was simply `Normal` at that moment. Workshop 2 stands: Priority marks a second tender.
- **Project name = `ItemDesc`.** Two quotes for the same project share it (one `2nd tenderer`, one `Normal`). This is the field to match split tenders on.
- `Type` values seen: Normal, EXPRESS, Major Projects, Reject-Design (en dash). Status values seen: Prospect, Sent, ACCEPTED, REJECTED, CANCEL.
- **Quotes carry `JobNo`** (ACCEPTED quotes show the job number). The quote-to-job link can also be read from the quote.
- **`totalTF` is reliable**: filled on priced quotes, 0 on unpriced ones (my earlier worry about an unreliable total was wrong). Many quotes are created at 0 and priced later, which exposed the amount bug below.
- Bug found and fixed: the worker only filled a *blank* amount, so a deal created at 0 stayed at 0. Now 0 counts as blank.
- Each quote in the list carries about 7 KB (mostly `FooterText`). The dispatchers now strip the long text fields while parsing.
- Open: should a later Jim2 total overwrite an amount HubSpot already holds (revised quotes)? Today a non-zero amount is left alone.

## Email trigger (built 7 Dec 2026, option a chosen by Yeran)
- `baresque__quote-email-trigger__v2.json`: Webhook (POST, no authentication, responds immediately) > `Settings` > `Get Thread IDs` > loop > `Process Thread` (email worker). Failures go to `ERROR TRACKING`.
- New random webhook path (not the old one, which is in git history). The HubSpot app Target URL must be changed at cutover; the two workflows have different URLs so both can be published during testing.
- Validator error `webhook-no-auth` accepted on purpose: HubSpot legacy app webhooks cannot send a header. Mitigations: immediate response, event type filter, numeric thread ids only, de-duplication, closed-thread skip, optional portal check (`enforcePortalCheck`, off until a real event shows portalId 21306972).
- The old inbox workflow still calls the old quote and job workers. It can be unpublished once the HubSpot URL has moved.
