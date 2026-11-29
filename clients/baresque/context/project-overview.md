# Project overview

## Client
Baresque Group sells design-led products through several brands: Baresque, Botton + Gardiner (BG or BGA), Func and Zintra. Zintra is acoustic panels. Botton + Gardiner is outdoor furniture. The Australian direct sales force is the focus. US brands sell through distributors and are out of scope. Only Baresque and BGA deals come in from Jim2.

Business pattern: project enquiry, samples, quote, then job. That is why samples, split tenders and quote-to-job matter.

## Systems

| System | Role |
|---|---|
| Jim2 (ERP, Happen Business) | Source of truth for quotes, jobs and products. Used as a pseudo CRM. |
| n8n (self-hosted on Hostinger) | Middleware. One-way sync from Jim2 to HubSpot today. |
| HubSpot (portal 21306972) | Sales Hub Professional and Marketing Hub Enterprise. Lead pipeline, Sales Pipeline, Shopify sync. |
| Shopify | Sample orders, customer accounts, product sync. Website is headless. Sampling team uses the SellerDash app. |
| Storyblok (CMS) and Cloudinary | Product content and images. Products flow CMS to Shopify to HubSpot. |
| Outlook / Microsoft 365 | A mailbox used only for quote emails (the "HubSpot quote inbox"). Its address is still to be confirmed. |
| Arrows | Project plan and sign-offs. |

## People

Baresque: JJ (Joshua Blaiklock), decision maker. Lee David, runs the detail and owns the dependency document. Jane Chiu, marketing and product data. Selina Wu, Jim2 expert and Jim2 licence manager. Angus Blaiklock, sales manager. Alison, validates leads with no routing rule.

Anicca: Yeran Hettiarachchy, lead and builder. Christian Aspro, commercials. Jessica Nacin, audit and scope. John Hill (Ucidity, a HubSpot partner that has closed) built the original n8n integration and has left.

## Scope in one page (SOW, 2 Oct 2026, locked 28 Oct)

In scope, n8n related:
- Jim2 integration repair in n8n: BDM coverage, deals with company, contact and owner, quote to job to Closed Won (SOW p.5, 8). Repair, not rebuild.
- Email logging: each email logs once, to the correct deal (SOW p.5).
- Shopify clean-up and a sample or website order that creates or joins a lead (SOW p.5).
- HubSpot deal to Jim2 quote update, dates only (SOW p.6, 9). Conditional on the Jim2 API allowing the update, to be confirmed by the end of week 2.
- Quote migration including contacts and companies (SOW p.9). No reload or reprocessing (SOW p.7).

Not n8n but in the project: lead pipeline, routing, playbooks, follow-up tasks, split tender flag, dashboards, portal hygiene, training (5 hrs), project management in Arrows.

Parked or out of scope: see `decisions-open-questions-scope.md`.

## Timeline (as given to Baresque on 9 Nov, estimates)

| Date | Milestone |
|---|---|
| 18 Dec | Build and internal testing complete. Anicca then closes for the holidays (the SOW says 19 Dec to 7 Jan). |
| 18 Dec | Sample contacts CSV due from Baresque |
| 12 Jan | Build walkthrough, then Baresque UAT (1 to 2 weeks), then about a week of fixes |
| 29 Jan | Build sign-off |
| Week after | End-user training, and migration (a sample run, then a full run) |
| Before 5 Feb | Final contact migration, before the n8n sync is switched on |
| 12 Feb | Go-live. About 25 Jan is possible if UAT finishes in a week. |
| After go-live | Reporting training |

JJ pushed back that this is longer than the 8 weeks in the SOW and wants training at the start of February. Yeran said he would keep Baresque updated and flag risks.
