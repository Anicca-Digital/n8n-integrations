# Decisions, open questions, risks and scope

## Decisions that affect the n8n work

| Date | Decision | Source |
|---|---|---|
| 29 Oct | Quotes stay in Jim2. Stages are set by Jim2 and BDMs do not move quotes by hand. ACCEPTED means signed with no deposit. Closed Won means the deposit or trading terms are in and the quote becomes a job. | Workshop 1 |
| 29 Oct | Fishing and Wait are removed from the Sales Pipeline. | Workshop 1 |
| 2 Nov | Product lines stay out of HubSpot. The PDF quote comes in by email to the quote inbox. | Workshop 2 |
| 2 Nov | Contact is the To address. CC is the Baresque team. Designer is Jim2 From, contractor is Jim2 Customer. | Workshop 2 |
| 2 Nov | Jim2 Priority marks a second tender. Quotes share a project name. | Workshop 2 |
| 2 Nov | A job is created only after the deposit or trading terms, one job per quote, and records its quote. Link on that. | Workshop 2 |
| 2 Nov | Only the expected close date goes from HubSpot to Jim2 (Required date), once a day overnight. No Closed Lost write-back. | Workshop 2 |
| 2 Nov | Product images and abandoned cart are parked. | Workshop 2 |
| 9 Nov | Real-time quote creation approved by JJ (change request, 5 hrs). Reply to Christian outstanding. | Walkthrough |
| 9 Nov | Product sync on hold. JJ said it was not scoped and Baresque has to clean up Jim2 first. | Walkthrough |
| 9 Nov | A lead cannot hold several deals. A website order not created by a BDM creates a lead. Needs Data Hub Starter. | Walkthrough |
| 9 Nov | Migration: quotes through n8n, contacts from Baresque's CSV. Final contact migration before the n8n sync is switched on. | Walkthrough |
| 9 Nov | One pipeline with brand views. Botton + Gardiner quotes and contacts come across with Baresque. | Walkthrough |

## Open questions (n8n relevant)

Owners are Baresque unless stated. Numbers are the workbook's W numbers. As of 17 Nov, 45 of 52 questions were still Open in the Sheet, and the 9 Nov walkthrough is not yet recorded there.

| Q | Question | Owner |
|---|---|---|
| W50 | Quote inbox name, and approval to connect n8n to it. Re-send Jim2 login instructions. | Selina, JJ |
| W51 | Is a one-day delay on updates acceptable, or should they run more often? A faster run has a cost. | JJ, Lee |
| W24 | Confirm the Jim2 API can update the quote Required date. Needed by the end of week 2. | JJ (Jim2 support) |
| W23 | Which system wins if a date changes in both? | JJ, Selina |
| W15 | Which Jim2 BDM matches which HubSpot user? | JJ |
| W07 | Confirmed BDM list for the sync. | JJ |
| W12 | Which Jim2 quote fields must reach HubSpot. Is a blank deal amount acceptable? | JJ, Selina |
| W16 | Does anything else write Quote Number? | Lee |
| W17 | Admin access to n8n, Hostinger, the Jim2 API and Shopify. | Lee |
| W49 | Add a Finish stage driven by the Jim2 job status? | JJ |
| W11 | How BDMs connect their inboxes, and which emails log to which record. | Lee |
| W19, W34 | Shopify order rules and which pipelines stay. Update after the 9 Nov decision. | Lee, JJ |
| W20 | Approve the 58 test and agency records and 42 excluded customers. | Lee |
| W52 | Products: what comes across, and stock code in the CMS and Shopify. | Lee, Jane |
| W30 | Migration: who exports from Jim2, in what format, which date range. | Lee, Selina |
| Other | Quote cutoff date for migration. Subject format of quote emails. Project name field in Jim2. Whether historical quotes carry line items. | Lee, Selina |

## Risks

- **Nobody at Baresque knows the n8n build.** JJ will judge the result. Fix, do not rebuild, and keep a written record.
- **Expectation gap on Jim2 data.** The SOW says Quote Total, Account Manager and several dates are not available. Test the real API.
- **Timeline.** Anicca closes around 18 to 19 Dec. The SOW assumed 8 weeks, and JJ wants training in early February. Late access, data or decisions pause streams.
- **Access.** The SOW assumed admin access to n8n, Hostinger, Jim2 API and Shopify before week 1. Status not confirmed.
- **Lead and deal association** is unresolved (see `shopify-and-hubspot.md`).
- **Single contact.** One person at Baresque carries most of the decisions.
- **Expectation on extras.** JJ pushed back on the product sync being proposed before it was scoped. Keep further extras to change requests through the account manager.

## Change requests and parked items

| Item | Status |
|---|---|
| Product sync Jim2 to Shopify and HubSpot, 15 hrs | Drafted. **On hold.** Images optional and done by Baresque. Needs Data Hub Starter. |
| Real-time quote creation from the quote email, 5 hrs | Drafted. JJ agreed on 9 Nov. Christian's email outstanding. The Sheet still says In scope. |
| Faster updates than nightly | Not quoted (W51) |
| Manufactured product mapping for the product sync | Not covered |
| Lead and deal scoring | Parked change request |
| Account tiers and quarterly check-ins (WF16) | Parked in the Sheet, described as build on 9 Nov. Settle with the account manager. |
| Abandoned cart, reorder and expansion tracking, AI and email deliverability | Parked (SOW p.7) |
| Finish stage | In scope only if Jim2 already sends the status. Otherwise a change request. |
| WF08 write-back | In scope but conditional on the Jim2 API (W24) |
| US brands, ongoing support, creating quotes in Jim2 from HubSpot, sales seats and permission sets | Out of scope |

## Out of date in the Sheet (as of 17 Nov)

- WF04 still describes a linked deal in the Ecommerce Pipeline. The board shows the new rule.
- WF18 is now covered by WF04. Keep the number.
- The Scope Checklist still says the Outlook quote-email trigger is In scope, and mentions Data Hub Professional. Starter is enough for custom mappings.
- Statuses and the Questions tab were last refreshed on 4 Nov. Only WF01 is Confirmed.
- Data & Export Requests dates (6 and 9 Nov) have passed.
- The `[READY] Pipeline Management` tab still describes a clone deal in the Ecommerce Pipeline for sample orders.
