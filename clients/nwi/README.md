# NWI: Deal Closed Won -> Business Central

One workflow: `[NWI] HubSpot Deal Closed Won -> BC Customer + Sales Order` (`workflows/nwi__deal-closedwon-to-bc__v1.json`).

**Trigger:** HubSpot webhook `POST /webhook/nwi-hubspot-deal-closedwon`, real time, one execution per deal. The workflow in n8n is the source of truth (exported 2026-11-11, n8n Cloud `nwigroup.app.n8n.cloud`).

**What it does:** loads the deal, its **primary company**, its first **contact** and line items. HubSpot **company** = BC **customer**: the company hosts all customer properties (name, address, phone, email, invoice email, website, ABN, segment, responsibility center, location code, `business_central_id`). Company has `business_central_id`: update that BC customer through the OData page. No ID: create it through the OData `Customer_Card` page and write its number back to the company. Then create the BC sales order (header + lines), write the order number to `bc_order_id` on the deal and set the order page fields. Segment and Sub Segment go to the customer (from the company) and to the BC contact card (from the contact, via the `Contact_Card` web service). Finally the HubSpot **contact** = BC **Person contact**: created under the customer's company contact (or updated when the contact has `business_central_record_id`), its number written back to the contact, and set as the customer's **Primary Contact No.** (shown as *ERC Primary Contact Name*, which is read-only).

## Safety rails
- NOTE: the live workflow has no trigger-event filter. Every event the HubSpot subscription sends starts an order, including an un-tick of `closed_won`.
- Deal with no associated company or no line items fails the run. Several companies: the one marked Primary is used. A deal with no contact still gets its customer and order.
- Company with no name fails the run (it becomes the BC customer name).
- Duplicate guard: a deal that already has `bc_order_id` is skipped. The BC order's Purchase order No. is left blank on purpose, so BC holds no copy of the deal ID. If an order is created but the write-back to the deal fails, set `bc_order_id` by hand before re-running, or a second order is created.
- Any line with no SKU, quantity or price fails the run before anything is written to BC.
- `business_central_id` on the company (or `business_central_record_id` on the contact) that finds 0 or 2+ BC records fails the run; no duplicate is created.
- No retries on the two create calls.

## Why customers are created through OData
The standard API create fails with "GST Bus. Posting Group ... (GST 10%) cannot be found": BC applies a customer template default that does not exist, and no API field can override it. The OData `Customer_Card` page (web service published in BC, page 21) accepts the posting groups directly (`DOMESTIC` for Gen., VAT/GST and Customer posting group, same as existing customers). Keep that web service published. Fixing the GST group on the BC customer templates (COMPANY / CUST000001) would let this go back to the standard API.

## Primary contact
Runs after the order is created, so a failure here never blocks the order. It looks up the customer's company contact, then updates the BC contact (contact has a BC ID) or creates a Person contact under it and writes the number to the HubSpot contact, then sets `Primary_Contact_No` on the customer card. Skipped when the deal has no contact or the contact has no first or last name.

## Sales order fields
The order is created through the standard API (header + lines, with Order / Posting / Requested Delivery dates from the deal). After the order number is written to the deal's `bc_order_id`, the Sales Order page (web service `SalesOrder`, page 42) sets the rest: Document_Date (`document_date`), Due_Date (`due_date`), ERC_Print_Option (`print_option`), ERC_FOB_Option (`fob_option`), Product_Category (`product_category`), WorkDescription (`description`) and Job_Description (`job_description`). Blank values are not sent. The order's Purchase order No. (External_Document_No) is left blank. Keep the `SalesOrder` web service published.

## BC -> HubSpot syncs (every 15 minutes)
The scheduled workflows run every 15 minutes (Australia/Sydney), staggered by a few minutes so they do not start together. Each finds BC records changed in the look-back window before the run (`lookbackHours` in Settings, default 1 hour, so a missed run is picked up by the next) and matches the HubSpot record by its BC number. The deals sync only updates; the company and contact syncs create missing records and update existing ones, writing only properties that differ. BC wins; a blank BC value never clears HubSpot.
- `nwi__bc-salesorders-to-hubspot-deals__v1.json`: sales orders -> deals (match `bc_order_id`). Also syncs line items (BC wins): if a deal's lines differ from the BC sales lines, creates the BC lines and archives the old ones. `Full Line Check (manual)` trigger catches up the last year.
- `nwi__bc-customers-to-hubspot-companies__v1.json` (:02): customers -> companies (match `business_central_id`). Creates missing companies (not blocked, with a name) and updates changed ones. The properties synced are one row each in the **Fields To Sync** node (BC field -> HubSpot property): add or delete rows there, nothing else needs editing.
- `nwi__bc-contacts-to-hubspot-contacts__v1.json` (:04): Person contacts -> contacts (match `business_central_record_id`): name, email, phone, mobile. The properties synced are one row each in the **Fields To Sync** node (BC contact card field -> HubSpot property): add or delete rows there. Name is split into first/last name (set in Settings). Creates missing contacts already associated to the company of their BC customer (`IntegrationCustomerNo` on the BC contact card); existing contacts are updated and associated to that company too.

## HubSpot -> BC syncs (every 15 minutes, update only, never create)
Run at :08 and :10, after the BC -> HubSpot syncs of the same quarter hour. HubSpot wins when both sides changed the same field inside one window; otherwise the latest edit simply flows to the other system. Each finds HubSpot records modified in the look-back window that already have a BC number, compares them with BC (50 per read) and PATCHes only the differing fields (one call per changed record). A blank HubSpot value never clears BC; a record BC rejects is skipped and the run carries on.
- `nwi__hubspot-companies-to-bc-customers__v1.json`: companies -> `Customer_Card` (blocked customers skipped; posting groups, payment terms and primary contact never touched).
- `nwi__hubspot-contacts-to-bc-contacts__v1.json`: contacts -> `Contact_Card` (name = first + last name, email, phone, mobile, segment, sub segment).

## BC items -> HubSpot products (`nwi__bc-items-to-hubspot-products__v1.json`)
Every 15 minutes (at :06) plus a manual *Full Load* trigger for the first run. Non-blocked BC items, all service costs and direct-posting G/L accounts become HubSpot products, matched on SKU (`hs_sku` = BC item number, service cost code or account number): missing ones are created, existing ones updated with only the properties that differ. BC wins; blanks never clear HubSpot. Name = item name, price = unit price, cost = unit cost, description = BC Description 2, product type: items (Inventory / Service / Non-Inventory) -> Item, service costs -> Cost, G/L accounts -> G/L Account (editable in Settings; must match a HubSpot product type option). Items also get quantity on hand (`qty_on_hand`, from the items API field `inventory`). The order quantities (on purchase, sales, production and service order, component lines) are not synced: BC calculates them and the integration user cannot read them. Nothing is deleted or archived.


## Adding or removing a synced property
Every sync workflow has the same layout: a **Settings** node (window, BC connection, matching property) and a **Fields To Sync** node with one row per property (BC field name -> HubSpot internal property name). To add a property, add a row; to remove one, delete its row. Nothing else needs editing, and each workflow has a READ ME sticky explaining it. Special handling stays in code and Settings: country names (companies), the first/last name split (contacts), the item type map (products).

## Deal Closed Won: failure handling
Any failed step (BC or HubSpot error, or a validation stop such as a missing SKU) sends the run to *Build Failure Details*: the deal is moved back to Qualified To Buy (`qualifiedtobuy`), `closed_won` is cleared, and a HubSpot task is created on the deal, assigned to the deal owner, with the reason and the instruction to set the stage back to Closed Won after the fix. The run then ends as failed. A *Deal Is Closed Won* check at the start ignores webhook events for deals that are no longer closed won, which stops the reset from re-triggering the workflow. If a BC order was already created before the failure, the task says so (check or delete it before closing the deal again).
