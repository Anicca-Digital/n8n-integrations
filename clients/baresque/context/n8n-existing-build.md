# The existing n8n build

## What is known

- Self-hosted n8n on Hostinger. Built from the start of 2026 by John Hill (Ucidity). Ucidity has since closed and nobody inside Baresque knows the build. JJ said on 16 Sep that if it were going to be similar, they would be better off starting again. The agreed approach is **fix, not rebuild**, and he will judge Anicca on the result.
- One-way sync from Jim2 to HubSpot. Quotes become deals in the Sales Pipeline. Jobs are also deals (Jim2 Type = Job).
- Create and update both run on one schedule, once a day at midnight. An email sent to the quote inbox just sits there until that run: no workflow reacts to it (audit finding, to be re-checked in the build).
- Only Baresque and BGA deals can come in from Jim2. The workflow is limited to one person today (a conditional that has to be removed for the migration run).
- Two sub-workflows were seen in the audit (names exact):
  - `BAR001:Baresque | SUB | Sync Jim2 Quote to HubSpot Deal`
  - `BAR001:Baresque | SUB | Sync Jim2 Job to HubSpot Deal`
- The full list of workflows on the instance has not been written down. Export and list them before changing anything.

## What the audit found wrong

Source: Yeran's pre-sales audit notes ("Baresque Yeran Notes", 25 to 30 hrs estimated) and the SOW.

| # | Problem | Cause found | Direction |
|---|---|---|---|
| 1 | Jobs are not linked to their quote | An incorrect `if` condition in the Job sub-workflow. It finds the quote but fails to associate it. | Fix the condition. Jim2 jobs carry `quoteNo`, so link on that (see `jim2-api.md`). |
| 2 | Deals have no contact | The quote payload used by the sync has no contact email, so the sub-workflow cannot find the contact. Quote payloads sometimes carry `attn` (a contact name). Contacts today mostly associate through email logging. | Workshop 2 decided the contact is the address the quote was emailed to (To). Nightly updates can fall back to matching `attn` against the contacts on the company (idea from the audit, not agreed). |
| 3 | Sync is one-way. Sales cannot edit dates | Design | Write back one field only: expected close date to the Jim2 Required date (see WF08). |
| 4 | Midnight sync overwrites dates and lost deals entered by sales | Update step writes every field | The nightly job must not overwrite those. Define exactly which fields n8n owns. |
| 5 | Split tenders counted twice | No link between related deals | WF05 (a HubSpot workflow) flags them. n8n must expose the Jim2 Priority and the project name. |
| 6 | Emails logged twice, to the wrong deal, or not at all | The inbox email is captured by HubSpot, and the integration also logs the email manually. | Idea from the audit: turn off HubSpot's automatic email association to deals (keep contact and company), and let n8n associate each email to the right deal using the Jim2 ID. Not yet agreed with Baresque. |
| 7 | Deal amounts are blank | The SOW says the API does not expose Quote Total, Account Manager and several dates. | The Jim2 docs for 4.6.9882.203 list `totalTF`, `totalTP` and an `accountManager.id` filter. Baresque's version may be older. Test on their instance. |
| 8 | New leads do not link to deals | No lead logic in the existing build | Idea from the audit: link a new deal to the most recent lead that has no deal. A lead cannot hold several deals (see `shopify-and-hubspot.md`), so this rule needs agreeing. |

## Emails

Sales Support emails the quote (PDF) to the BDM, who forwards it to the client with a cover email. The HubSpot quote inbox is in the To or CC of that email. The audit notes show: most deals have duplicate emails, many only capture Sales Support's emails, and replies are lost if the contact does not reply-all. Treat email logging as a separate stream of work from the deal sync and agree rules with Baresque (W11 is still open).

## How to inspect before you change anything

1. Export all workflows as JSON into `existing/` (do not edit the live ones until you have a copy).
2. List each workflow: trigger, schedule, credentials used, which HubSpot objects and properties it writes, which Jim2 endpoints it calls.
3. Run the sub-workflows against one known quote and one known job in a test copy. The audit notes have example quotes and jobs.
4. Write what you find into this file.
