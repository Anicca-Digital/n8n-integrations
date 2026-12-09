# Baresque Jim2 to HubSpot integration: brief for writing UAT test cases

Purpose: describe everything the n8n integration does, so UAT test cases can be written without reading the workflows.
Status of the build: all workflows validated and mostly tested one by one by the build owner; the full end-to-end run on real data is what UAT proves. Facts below are from the repo on 9 Dec 2026. Anything marked **(confirm)** is an assumption to check during UAT.

---

## 1. Scope in one paragraph

Jim2 (job and quoting system) is the source of truth. n8n copies Jim2 quotes, jobs and the people on them into HubSpot (portal 21306972, Sales Pipeline `805555820`). It is **one-way, Jim2 to HubSpot**, with exactly one exception: the BDM's expected close date in HubSpot is written back to the Jim2 quote's Required date. A quote email sent from the shared inbox also creates or finds the deal and links the right contact. HubSpot never creates deals or companies in Jim2.

## 2. The four things UAT must cover

| # | Flow | Trigger | Result in HubSpot |
|---|---|---|---|
| A | **Quote to deal** (midnight sync) | Nightly at midnight Sydney, or run by hand | A deal per open Jim2 quote, linked to its company, with status, stage, amount, account manager, comments and BD name |
| B | **Job to deal** (midnight sync) | Nightly at midnight Sydney, or run by hand | The quote's deal is converted to a job deal: job id, job status, amount, renamed |
| C | **Quote email to deal and contacts** | A new message in the HubSpot shared inbox (webhook, near real time) | Deal found or created, each external To address linked as a contact, one email record linked to deal, company and contacts, thread closed |
| D | **Expected close date back to Jim2** | Nightly at 02:15 Sydney, or run by hand | The deal's Close date becomes the Jim2 quote's Required date |
| E | Contact reply email (supporting) | HubSpot contact email-activity event | The contact's latest email is linked to the deal named in its subject |

## 3. Systems and fixed values

| Item | Value |
|---|---|
| Jim2 API | `https://baresque.jim2.cloud:28443/Jim_bg/api/v1/` (read; one write: quote `DateReq`) |
| HubSpot portal / pipeline | 21306972 / Sales Pipeline `805555820` |
| n8n | 2.0.2 self-hosted. Workflows are named `BAR001:Baresque | …` and sit in folders `01 Jim2 to HubSpot sync`, `02 Email logging`, `03 Company and contact helpers` |
| Run logs (n8n data tables) | `Jim2 HubSpot Quote Sync Trackng`, `Jim2 to HS Job Sync Tracking`, `Midnight Sync Tracking Errors`, `ERROR TRACKING (Primary Log for reviewing)` |
| Internal email domain (never a contact) | `@baresque.com.au` |
| HubSpot stages | Prospect `1185288085`, Booked `1185288086`, Sent `1185288088`, Estimate `1333718182`, Est. Comp. `1333718183`, ACCEPTED `1333718184`, Closed Won `1185288089`, Finished `1505244321` (switched off), Closed Lost `1185288090`, Fishing `1185288084`, Wait `1224204063` |

## 4. Workflow inventory

| Workflow (n8n name) | Role |
|---|---|
| TRIGGER \| Sync Jim2 Quotes to HubSpot (v2) | Quote dispatcher: midnight schedule or manual run. Lists changed Jim2 quotes, runs the worker on each one at a time, then decides status and stage changes |
| SUB \| Sync Jim2 Quote to HubSpot Deal (v2) | Quote worker: creates or updates one deal |
| TRIGGER \| Sync Jim2 Jobs to HubSpot (v2) | Job dispatcher: lists Jim2 jobs and runs the job worker on each |
| SUB \| Sync Jim2 Job to HubSpot Deal (v2) | Job worker: converts the quote deal into a job deal |
| SUB \| Convert HS Quote to HS Job Deal (v2) | Sets the job id, marks the deal as Job and renames it |
| SUB \| Get Jim2 Quote details / Job details / Job total / Quote Owner from Comments (v2) | Read-only Jim2 helpers |
| TRIGGER \| Quote Email from HubSpot Inbox (v2) | Webhook that receives new shared-inbox messages and calls the email worker once per thread |
| SUB \| Quote Email to Deal and Contacts (v2) | Email worker |
| SUB \| Create HubSpot Company / Create HubSpot Contact / Find HubSpot Company / Data - Associate Contacts to single Company | Find-or-create helpers for companies and contacts (create-only, see section 7) |
| SUB \| Get Jim2 Card (Company / Contact) details | Reads a Jim2 card |
| WEBHOOK \| Link contact reply email to Deal (v2) | Flow E |
| WF08 \| HubSpot Close Date to Jim2 Required Date | Flow D |
| SUB \| Add Inbox attachment to HS Deal | Saves email PDFs to the deal (unchanged, older workflow) |
| Get Jim2 Read Token | Gets a Jim2 access token (older workflow, still used by all Jim2 calls) |

## 5. Flow A: Jim2 quote to HubSpot deal

**Trigger and scope.** Every night, or by hand. The dispatcher asks Jim2 for quotes **changed since a start date** (fixed date for the first full load, then a rolling window of 3 days). It covers **all account managers**. Quotes in these Jim2 statuses are finished: ACCEPTED, REJECTED, CANCEL. Fishing quotes are never pushed (section 9).

**What happens to each quote** (one at a time):

1. Open quote (anything except ACCEPTED, REJECTED, CANCEL): the worker runs.
2. Finished quote: only an **existing** deal is updated; a finished quote never creates a deal.
3. The worker searches HubSpot for a deal whose `jim2_quote_id` equals the Jim2 quote number.
   - **No deal:** it finds or creates the HubSpot company for the quote's Jim2 customer card (see section 7), creates the deal, and links deal to company.
   - **Deal exists:** no second deal. It only fills gaps and applies the amount rule below.
4. The dispatcher then compares the Jim2 status with HubSpot and writes status text and stage (section 6).

**Properties on a new deal:**

| HubSpot property | Source in Jim2 |
|---|---|
| Deal name | `<Company name> - <Jim2 quote number>` |
| Pipeline / stage | Sales Pipeline / stage matching the Jim2 status (fallback Prospect) |
| `jim2_quote_id` | Quote number |
| `jim2_object_to_create` | "Quote" |
| `jim2_quote_status` | Jim2 status text |
| `amount` | Quote total (`totalTF`) |
| `jim2_quote_comments` | All quote comments, joined |
| `jim2_quote_bd` | The `BD = Name` lines from the comments |
| `jim2_account_manager` | Initials from the quote's own account manager card, e.g. `CHEV.JACK` |
| `hs_all_assigned_business_unit_ids` (Brands) | From Jim2 `BranchCode`: BF, BIP, BT write Baresque Group (`0`); BG writes B+G (`344677`); other branch codes leave it unchanged |
| `second_tender_flag` | `true` when Jim2 `Priority` is "2nd tenderer", else `false` |
| `project_name` | Jim2 `ItemDesc`, only when not blank |
| Designer | The quote's `from` card: its company is linked to the deal with the "Designer" association label (ID 25) |

Brand, second-tender flag and project name are also refreshed on **existing** deals each run.

**Amount rule.** New deal: Jim2 total. Existing deal: updated whenever the Jim2 total is above 0 and differs from the HubSpot amount (a revised Jim2 total overwrites). A Jim2 total of 0 never overwrites anything.

**Account manager.** n8n writes the initials to `jim2_account_manager`. It never sets the HubSpot owner itself. Owner assignment from those initials is assumed to be done by an existing HubSpot workflow **(confirm)**.

**Run log.** One row per quote in `Jim2 HubSpot Quote Sync Trackng` (`QuoteID`, `syncStatus`, `syncSubStatus`, `syncNotes`, `accountOwner`). Values seen: `SYNC_SUCCESS`, `NO_SYNC` (e.g. `DEAL_EXISTS`, `SKIPPED_STATUS`), `SYNC_UPDATE`, `SYNC_CHECK` (`NO_DEAL`, `STAGE_WOULD_MOVE`, `STAGE_UNCHANGED`), `ERROR`.

## 6. Status and stage rules (part of flow A)

Mapping from Jim2 quote status to HubSpot stage (matching ignores case, spaces and full stops):

| Jim2 status | HubSpot stage |
|---|---|
| Prospect | Prospect |
| Booked | Booked |
| Sent | Sent |
| Estimate | Estimate |
| Est. Comp. | Est. Comp. |
| ACCEPTED | ACCEPTED |
| REJECTED | Closed Lost |
| CANCEL | Closed Lost |
| Fishing | **Not pushed at all** |

Rules:

- The Jim2 status text is copied to `jim2_quote_status` whenever it changes.
- A deal is **never moved** when: it already has a job (`jim2_job_id`), or it sits in Closed Won, Finished or Closed Lost, or it is already in the right stage, or the Jim2 status is not in the table.
- n8n **never sets Closed Won or Finished**. Closed Won is set by a HubSpot workflow when the job is linked **(confirm)**. Finished is switched off pending a decision.
- `stageWriteMode` in the dispatcher Settings controls whether stages are actually moved. `'log'` only records `STAGE_WOULD_MOVE` rows; `'write'` moves the deals. UAT should run in the mode the go-live will use **(confirm which)**.
- Wait stage deals are never moved by status.

## 7. Companies and contacts

**Companies** (created when a quote deal is created, and for a quote's designer):
- Match order: Jim2 ID, then ABN, then legal company name, then company name. If several match, the first is used. Weak ambiguous matches (ABN, legal name, name) are logged.
- **Create-only.** If the company exists it is returned and linked; **nothing is written to it**. A new company is created with name, address, Jim2 ID, legal company name and ABN.
- Creating a company does **not** create the contacts on the Jim2 card.

**Contacts** (created from the quote email, flow C):
- Match order: Jim2 contact ID (`<card>-<n>`), then email address.
- **Create-only.** An existing contact is linked and never modified. A new contact is created with name, email and phone from the Jim2 card, and its Jim2 IDs.
- The contact is linked to the deal, and to the company.

## 8. Flow B: Jim2 job to HubSpot deal

**Trigger and scope.** Nightly, or by hand. The dispatcher lists Jim2 jobs with `Current = T` (all account managers). A job is skipped only if the log shows it already synced **and** its Jim2 status is FINISH; new, open or failed jobs are processed every night.

**What the worker does:**
1. Reads the job and its quote number. A job **with no quote number** returns `NO_SYNC / NO_QUOTE_NUMBER`; nothing is created.
2. Finds the deal by quote number. If missing, creates it through the quote sync.
3. Converts it: sets `jim2_job_id`, `jim2_type_quote_or_job = Job`, and renames the deal `<Company> - <Quote> / <Job>`. Safe to run twice.
4. Writes `jim2_job_status` and sets `amount` to the **job total** (sum of the job's stock lines).
5. Sets the account manager initials when the deal has no owner.

**Run log.** `Jim2 to HS Job Sync Tracking`, one row per job (`SYNC_SUCCESS`, `NO_SYNC`, `ERROR`).

**Not covered by n8n:** moving the deal to Closed Won when the job exists is a HubSpot workflow **(confirm)**. The Finished stage is off.

## 9. Fishing quotes

Jim2 quotes with status **Fishing** are skipped everywhere: the dispatcher drops them, and the worker returns `NO_SYNC / SKIPPED_STATUS` if one arrives another way (for example from a quote email). No deal is created and no existing deal is touched. Fishing belongs in HubSpot leads. The 344 deals already in the HubSpot Fishing stage are being converted to leads separately, not by n8n.

## 10. Flow C: quote email to deal and contacts

**Trigger.** HubSpot sends a `conversation.newMessage` event to an n8n webhook for each new message in the shared inbox. The webhook answers immediately, accepts only that event type, ignores bad thread ids and runs the email worker **once per thread** even if several events arrive.

**Email worker steps:**
1. If the thread is already closed: stop (`SKIPPED_CLOSED`).
2. Read the latest message. Take the quote number from the subject (`Q#123`) or the job number (`J#123`). No number: nothing happens (`NO_NUMBER`) and the problem is logged.
3. Find the deal. If missing, create it through the quote sync (or job sync).
4. **Contacts = the external addresses in the To field only.** CC is ignored. Anything ending `@baresque.com.au`, and `(via …)` aliases, are never contacts. Each external To address is found by email or created, and linked to the deal. If a Jim2 card contact matches the address, the card's name and phone are used.
5. The email is logged **once** and linked to the deal, the company and each contact. The logged subject gets the suffix ` ** SAVED TO DEAL **`.
6. PDF attachments are saved to the deal.
7. The thread is **closed only after everything succeeded**. On any failure the thread stays open and a row is written to `ERROR TRACKING (Primary Log for reviewing)`.

Results: `EMAIL_LOGGED`, `SKIPPED_CLOSED`, `NO_NUMBER`, `NO_MESSAGE`, `DEAL_NOT_CREATED`.

**Security note for testers.** The webhook has no login; its random URL path is the only secret. It must not be shared or pasted into documents.

## 11. Flow D: expected close date back to Jim2

Nightly at 02:15 Sydney, or by hand. It looks at deals in the Sales Pipeline that have a `jim2_quote_id` and a Close date, were edited in the last 26 hours, and are **not** in Closed Won, Finished or Closed Lost (up to 100 per run). It compares HubSpot's Close date (as a calendar day, Australia/Sydney) with the Jim2 quote's Required date and writes the HubSpot date to Jim2 **only when they differ**. HubSpot wins. Nothing else is ever written to Jim2. Failures go to `ERROR TRACKING`.

## 12. Flow E: contact reply email

For each contact in the HubSpot event, finds the contact's most recent email, reads `Q#` or `J#` from the subject, finds the deal and **links that same email record to the deal** (no copy, so no duplicates). Repeat events are harmless. No number or no deal: nothing happens.

## 13. Things that are deliberately NOT done

- Jim2 never overwrites existing HubSpot company or contact data.
- Nothing from HubSpot creates a deal, company or contact in Jim2 (the old HubSpot-to-Jim2 workflows are retired).
- n8n never sets Closed Won or Finished, never changes a Closed Lost deal, and never changes a Jim2 quote status.
- Fishing quotes are not synced.
- Shopify order to lead is HubSpot-side, not part of n8n.
- The one-off migration of historical quotes, and the import of cleaned companies and contacts, are separate from this integration.
- Customer tiers, National Account Group, Top Listing, parent-child companies are HubSpot import and configuration, not n8n.

## 14. Known limits and risks to keep in mind

- **Timing.** The sync is nightly. A quote created or changed in Jim2 today appears in HubSpot after midnight. The email flow is near real time.
- **Search lag.** HubSpot search can lag a few seconds after a create; the worker waits 10 seconds before looking the company up.
- **First full load** is large (every manager's quotes since the start date) and slow; run it in `'log'` stage mode first.
- **List size.** The Jim2 list size cap on a very large first load is unconfirmed.
- **Unmapped branch codes** (func., Zintra, Jarvis, HO, state branches, MKT/IT, PD) leave the Brands field unchanged.
- **Brands is HubSpot's Business Units field.** Whether the API accepts writes to it is unproven. If it refuses, the other fields still sync.
- **A matched existing company keeps a blank Jim2 ID**, because companies are never updated; it is matched by ABN or name each time.
- The Close date to Required date write assumes HubSpot's portal time zone is Australia/Sydney **(confirm)**.
- The Jim2 token workflow is the older one and still holds the old secret (security clean-up pending).

## 15. What a tester needs before starting

| Need | Why |
|---|---|
| A Jim2 login to create quotes and jobs (or a BDM to do it) | Flows A, B and D start in Jim2 |
| Access to HubSpot deals, companies, contacts, the shared inbox and the Sales Pipeline stage list | To see results |
| Read access to the n8n run logs and executions | To see statuses and errors |
| Test companies and contacts: one that already exists in HubSpot (matched by Jim2 ID, by ABN, by name), one brand-new, one with the same ABN as another | Matching rules |
| A test quote for each Jim2 status in section 6, plus a Fishing quote | Stage mapping and skip |
| A quote with a designer (`from` card), a second tender, a project name, and branches BF, BT, BG and an unmapped one | Properties |
| Test emails to the shared inbox: To with one new address, To with an existing contact, CC with a Baresque person, a subject with no number, a subject with a job number, two To addresses | Flow C |

## 16. Where to look for evidence

| Check | Where |
|---|---|
| Did the nightly run process the quote or job? | The three run-log data tables (filter by quote or job number) |
| Why did something fail? | `Midnight Sync Tracking Errors` and `ERROR TRACKING (Primary Log for reviewing)`; the failed execution in n8n |
| Is the deal right? | The HubSpot deal: properties, stage, associations (company, contacts, Designer label), activity timeline |
| Was a company or contact modified? | The record's property history in HubSpot: it should show no edits by n8n on existing records |
| Was the email logged once? | The deal, company and contact timelines: one email each |
| Did the close date reach Jim2? | The quote's Required date in Jim2 |

## 17. Suggested test dimensions (for writing the cases)

- Happy path per flow, then the same input run **twice** (must not duplicate deals, contacts or emails).
- Each Jim2 status and its stage; protected stages (job, Closed Won, Finished, Closed Lost).
- Amount: new quote at 0 then priced later; revised total; HubSpot amount edited by hand.
- Company matching: by Jim2 ID, ABN, legal name, name; duplicates; existing record not modified.
- Contacts: new, existing by email, existing by Jim2 ID, no email on the card, Baresque address, CC-only, several To addresses.
- Associations: deal to company, deal to contact, deal to designer company (label), email to deal, company and contacts.
- Job: with and without a quote number, quote deal missing, job status changes, job total.
- Email: no number, quote number, job number, closed thread, attachment, failure leaves thread open.
- Close date: change in HubSpot, equal dates, blank date, excluded stages, Jim2 refusing the write.
- Error handling: one bad record must not stop the others; the problem is logged.
