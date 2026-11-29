# Shopify and HubSpot notes

## Shopify

- The website is headless. Orders arrive through "Baresque headless integration". BDMs also create **draft orders** in Shopify (Channel shows "Draft Orders"). Sample orders can come either way. Requests for manufactured products go by email to Sales Support.
- HubSpot's Shopify connector stalled around May to September, after Shopify moved to its Orders pipeline. HubSpot's own sync now creates Orders, and website and draft orders cannot be told apart once they are in HubSpot. Orders do not link to leads.
- The Shopify admin **Channel** column separates the two order types. In the REST payload this should correspond to `source_name` and `app_id`, but for a custom headless channel the exact values are **not confirmed**. A draft order should show `source_name` = `shopify_draft_order` and a staff `user_id`. Get the raw JSON for one real website order and one real draft order and compare before building any branch. An example payload with both shapes is in the handover scripts zip (`shopify_order_payload_example.json`). It is fictional.
- Products flow Storyblok (CMS) to Shopify to HubSpot. The stock code fields in the CMS and Shopify are empty. Jim2 has one stock code per design and Shopify variants are the colours. Product images sit in Cloudinary and Storyblok, not Shopify.
- 349 duplicate sync errors, 58 test and agency records and 42 excluded customers came from Anicca's audit. Baresque did not recognise them (W20), so confirm before removing anything.
- **Data Hub Starter** (one seat, billed by HubSpot) is needed for custom mapping in the Shopify integration. Source: HubSpot knowledge base, "Connect HubSpot and Shopify (Data Sync)". Baresque has not decided yet.

## HubSpot

- Portal 21306972. Sales Hub Professional and Marketing Hub Enterprise (SOW). Time zone Australia/Sydney, currency AUD. Four deal pipelines exist (Sales, Ecommerce, B&G, Test Lead) and a Leads-object pipeline called "Test Lead pipeline". A Projects custom object exists for case studies.
- **Lead pipeline (Leads object):** New Leads (Form Fills), Attempting, Connected, Qualified, Project Identified, Disqualified. The Marketing Brochure Download stage is retired.
- **Sales Pipeline (deal), holds Jim2 quotes and jobs:** Prospect, Booked, Sent, Estimate, Est. Comp., ACCEPTED, Closed Won, Finish (new, pending W49), Closed Lost. Fishing and Wait are removed. Jobs are deals with Jim2 Type = Job. Stage probabilities need resetting with the team. Stages are set by Jim2.
- **Ecommerce Pipeline:** Checkout Abandoned to Shipped, existing. Its future is open (W34). The workbook still describes a clone deal here for sample orders. That is out of date: there is no separate deal pipeline for orders.
- **Existing properties:** Quote Number, Job Number, Jim2 ID, brand. Property names planned in the workbook (proposed, verify in the portal before use): `quote_number`, `job_number`, `closedate`, `split_tender_flag`, `jim2_job_status`, `closed_lost_reason`, `hubspot_owner_id`.
- **Brand:** one pipeline with views filtered by a brand property. Botton + Gardiner data comes in with Baresque. Jim2's branch field identifies the brand.

## Associations

- **Orders and leads:** HubSpot's API reference lists no built-in association between Orders and Leads. Both associate with deals and contacts.
- **Leads and deals:** Yeran's investigation found that **a lead cannot hold several deals**, so the plan avoids linking orders to leads through deals. The HubSpot API reference read earlier lists the lead and deal association as many-to-many. These disagree, so test it in the Baresque portal before building anything that relies on either answer. This matters for WF07, split tenders, revised quotes, and "link a new deal to the most recent lead with no deal".
- **Deals and contacts:** the contact comes from the quote email's To address. A quote can have several contractor contacts.
- **Deals and companies:** designer and contractor come from Jim2 `from` and `customer`.
- **Emails:** the audit suggests turning off HubSpot's automatic email-to-deal association (keep contact and company) and letting n8n associate emails to the right deal by Jim2 ID. Not yet agreed.

## Lead process (HubSpot work around the n8n part)

These are HubSpot workflows, not n8n, and are listed so the n8n work fits them:
- WF01 form submitted creates a lead. WF02 routes by brand and state to a named BDM (routing table still to come from JJ, W39). WF03 notifies Sales Support at Project Identified.
- WF09 Attempting cadence: task on days 1, 3 and 5, marketing email day 10, Disqualified on day 15 (business days).
- WF10 Connected playbooks: Sample and Quote move the lead to Qualified and create a task. Every playbook creates a follow-up reminder for the BDM.
- **Project Identified:** Sales Support raises the quote in Jim2. The deal that n8n creates is linked to the lead. Whether the lead moves before or after the Jim2 quote exists is open (W05).
- WF11 to WF16: Sent, ACCEPTED, Finish and Closed Lost reminders, meeting reminders, quarterly account check-in. The account check-in (WF16) is disputed: the Sheet marks it as a parked change request, but it was described as part of the build on 9 Nov.
