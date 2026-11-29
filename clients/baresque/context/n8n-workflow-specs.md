# n8n workflow specs

Status key: **Confirmed** (client agreed), **Assumed** (our design, not yet confirmed), **To decide**. IDs match the workbook and board. Times are Australia/Sydney.

Design rules for all of them:
- Jim2 is the source of truth. n8n writes only the fields listed for each workflow.
- Match records on stable keys: quote number, job number, Jim2 ID. Never match on names unless the spec says so.
- Make every workflow safe to re-run. A second run must not create duplicates.
- Log each run (what was read, created, updated, skipped, failed) and alert on failures.
- Keep credentials in n8n credentials. Build and test in a copy before touching the live instance.

---

## WF17 | n8n: quote email → deal and PDF quote (Assumed)

Why: new quotes should appear in HubSpot when the email is sent, not the next day. JJ agreed on 9 Nov (a change request, 5 hours). **Reply to Christian's email confirming this is still outstanding.**

- **Trigger:** an email arrives in the HubSpot quote inbox (Outlook, Microsoft 365). Inbox name and approval to connect n8n to it: open (W50, owners Selina and JJ). Anicca is auditing the existing workflows and builds this trigger only if it is missing.
- **Steps:**
  1. Read the sender, To, CC, subject and the PDF attachment.
  2. Extract the quote number from the subject (matched by quote number and subject).
  3. Look the quote up in Jim2 by number (`api/v1/quotes/{quoteno}`).
  4. If a deal with that quote number does not exist, create it in the Sales Pipeline. If it exists, do not create another.
  5. Associate the contact from the **To** address. CC is the Baresque team and is not a contact. Create the contact if missing (rule to confirm).
  6. Attach the PDF quote to the deal once. Do not log the same email a second time.
- **Keeps working with WF06:** the nightly run updates the same deal. Matching on quote number prevents duplicates.
- **Not included:** later updates still run nightly. A faster run is not in scope and is not yet quoted (W51).
- **Open:** exact subject format and whether every quote email carries the quote number; what to do with emails that do not match any Jim2 quote; behaviour for revised quotes.

## WF06 | n8n: Jim2 quote → HubSpot deal, nightly update (Assumed)

- **Trigger:** schedule at midnight, or run by hand. Midnight is the current behaviour. How often updates should run is open (W51).
- **Reads:** Jim2 quotes changed since the last run (`lastModified` filter), for Baresque and BGA branches only.
- **Writes to the deal:** status (maps to the Sales Pipeline stage), dates, quote number, owner, brand, designer and contractor, split tender inputs.
- **Owner:** each confirmed Baresque and BGA BDM maps to a HubSpot user. The mapping list is not supplied yet (W15, W07).
- **Designer and contractor:** Designer is Jim2 `from`, contractor is Jim2 `customer`. Set them on the deal or company as agreed in the build.
- **Must stop:** overwriting dates or Closed Lost deals that sales changed in HubSpot. Define which fields n8n owns and skip the rest. The exception is the expected close date, which flows the other way (WF08).
- **Stage mapping:** Jim2 statuses already match the HubSpot stages (Prospect, Booked, Sent, Estimate, Est. Comp., ACCEPTED, Closed Won, Closed Lost, and Finish if approved). Exact status strings to be read from Jim2.
- **Amounts:** blank today. Test `totalTF` and `totalTP` on Baresque's instance (see `jim2-api.md`).
- **Split tender (feeds WF05):** pass the Jim2 `Priority` and the project name so the HubSpot workflow can flag and link the related deals. Project name field to confirm.
- **Open:** W12 (is a blank amount acceptable), W15, W16, W51.

## WF07 | n8n: Jim2 job → quote link and Closed Won (Assumed)

- **Trigger:** schedule at midnight, or run by hand.
- **Rule:** a quote becomes a job only after the deposit or trading terms, using Create Job on the accepted quote in Jim2. One job to one quote.
- **Link:** read each changed job (`lastModified`), take `quoteNo` (the quote it was created from), find the quote deal by quote number and associate the job. Fix the incorrect `if` in `BAR001:Baresque | SUB | Sync Jim2 Job to HubSpot Deal`.
- **Stage:** move the quote deal to Closed Won when the job exists. Move it to **Finish** when Jim2 sends a finished or invoiced status (W49: JJ is confirming internally whether to add Finish). Without a Finish stage, leave it in Closed Won.
- **Show:** the Jim2 job status as a property on the deal (`jim2_job_status`, name to confirm). Jim2 has other statuses between Closed Won and Finish. HubSpot only needs the two stages.
- **Open:** W13 (whether anything else uses Job Number), W14, W49.

## WF08 | n8n: HubSpot deal → Jim2 quote update, optional (To decide)

- **Trigger:** once a day, overnight. Reads deals whose expected close date changed in HubSpot.
- **Writes:** the BDM's expected close date to the Jim2 quote **Required date** (`DateReq`) by PATCH. Nothing else. Statuses and associations stay in Jim2. Closed Lost write-back was not requested.
- **Condition:** the Jim2 API must allow the update on Baresque's instance. The 4.6.9882.203 docs show `DateReq` as writable. Jim2 support still has to confirm (W24, owner JJ, needed by the end of week 2).
- **Open:** which system wins if both change a date (W23). Handle by letting HubSpot own the expected close date and Jim2 own everything else, unless Baresque says otherwise.

## Migration run (SOW: quote migration)

- **Quotes and jobs:** the existing quote sync is run once without its one-person condition and without the "changed since" limit, from a **cutoff date** that is still to confirm (Yeran recalled March last year). Baresque supplies no CSV for quotes.
- **Line items:** this is unresolved. The SOW migration wording says line items attached to a quote come across. Workshop 2 said product lines stay out of HubSpot, and the PDF quote is attached instead. On 9 Nov Lee asked, and Yeran said the n8n run would "pull across everything". Confirm what historical quotes carry before building.
- **Contacts and companies:** Baresque supplies a CSV (sample by 18 Dec, final run before 5 Feb). The final migration runs **before** the n8n sync is switched on. Contacts and companies must exist first, or deals have nothing to attach to.
- **No reload or reprocessing** (SOW p.7). Late data pauses that stream.
- **Plan:** a sample run first, then a full run in the week after build sign-off.

## WF04 and WF18 | Shopify website order → lead (Assumed; HubSpot-first)

These are mostly HubSpot work, not n8n. Documented here because n8n is the fallback.

- **Rule (9 Nov):** any Shopify order **not created by a BDM** (a website order) creates a lead. BDM draft orders do not. Repeat orders create separate leads, named from the order name and customer name. WF18 (manufactured product order creates a lead) is covered by this rule.
- **How:** HubSpot custom mapping of the Shopify **source name** field onto orders, then a HubSpot workflow on Orders that branches on it and creates the lead. This needs Data Hub Starter (one seat), which Baresque has to buy and has not yet decided.
- **n8n fallback:** if the source or channel value does not reach HubSpot, an n8n workflow reads each new Shopify order (`orders/create` webhook or Admin API), checks the channel, and creates the lead in HubSpot. Shopify's Channel column shows "Baresque headless integration" for website orders and "Draft Orders" for BDM orders. Check which API field carries it before building (see `shopify-and-hubspot.md`).
- **No separate deal pipeline** for orders, and no clone deal in the Ecommerce Pipeline.

## Optional | Product sync, Jim2 → Shopify and HubSpot (change request, on hold)

15 hours in the draft change request. **Not approved. JJ put it on hold on 9 Nov.** Do not build until it is approved.

- Daily schedule. Read Jim2 products (`api/v1/stock`, `lastModified`, limited to agreed stock groups). Create or update products in Shopify and HubSpot, matched on **stock code (SKU)**. Basic fields: stock code and description.
- Jim2 is the source of truth, so changes made in Shopify or HubSpot are overwritten.
- Manufactured products are out until their mapping is agreed. Colour variants in Shopify must be matched to Jim2 colour attributes.
- HubSpot's own Shopify sync matches products by name, so agree how it and n8n share the job to avoid duplicates.
- Images are optional and done by Baresque (Storyblok or Cloudinary to Shopify, then synced back).
- Needs Data Hub Starter for custom mappings in the Shopify integration.
