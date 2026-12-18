# Showtime Build Records

Resolved, instance-specific values for Showtime builds. **Only Showtime values belong here.** Never copy values from another client's records or from `shared/knowledge/05_Build_Records.md`. Leave a field empty until it is confirmed from Showtime's own systems.

---

## 1. HubSpot wedding enquiry → Tripleseat leads
*HubSpot project-app webhook → n8n → Tripleseat Lead Form API. 2 workflows: main + error handler. Status: v2 built (9 nodes, 4 Code nodes), no validate-only or test mode. Not imported. Build Mon 7 to Wed 9 Dec 2026; walkthrough Fri 11 Dec; UAT 11, 14, 15 Dec; go-live Fri 18 Dec.*

**Workflow IDs**
| Workflow | ID |
|---|---|
| Showtime \| HubSpot Wedding Enquiry to Tripleseat Leads | |
| Showtime \| Error Handler | |

**Resolved (Tanuj Gupta, Showtime, email 2026-12-07)**
- Tripleseat public authentication key: stored by Showtime in n8n as credential `Query Auth account`.
- Custom fields created by Peter Lynch: Budget Range = `198881` (dropdown), Flexible Wedding Date = `198884` (dropdown Yes/No). In Settings `leadFieldMap` as `custom_198881` / `custom_198884`.
- HubSpot credential on Showtime's n8n: `HubSpot Service Key account`.
- TripleSeat Web Lead source ID = `2`. In Settings `leadSourceId`.
- The couple's general information answer goes into `additional_information`, followed by a new line `Partner Name: <name>` (Settings `partnerNameProperty`, `partners_name`).
- One lead per enquiry (decision 2026-12-09, replaces one lead per venue). Lead ID, date and status are written back; the earlier per-venue HubSpot note was dropped.
- No validate-only or test mode (Showtime decision 2026-12-07): test leads are real, delete them afterwards.
- The `Query Auth account` credential (created and editable only by Tanuj Gupta) holds the key that authorises lead creation.
- No webhook signature check (Showtime decision 2026-12-07; no HubSpot client secret needed).
- Error notification must name the venue whose lead failed, so the team can fix it by hand without duplicating the successful leads (the **Finish** node does this).

**Resolved on Showtime's instance (from their export, 2026-12-08)**
| Item | Value |
|---|---|
| Main workflow ID | `PwUPGlhdChzMd6ED` |
| Error workflow ID | `6gisiSg9ecphsMBB` |
| Credential `HubSpot Service Key account` | `arZif3h5fNJtsJqd` |
| Credential `Query Auth account` | `eOJfI2SYSc3SNNZc` |
| Tripleseat lead form ID | `49480` (in Settings `tripleseatEndpoint`) |
| Tripleseat location IDs | Abbotsford Convent 37171, Aerial 32207, Cargo Hall 32208, Melbourne Town Hall 32210, Showtime Events Centre 32373 |
| Budget Range options (field 198881) | `$100 - $200`, `$200 - $250`, `$250 - $300`, `$300+` |

**Open items (`TODO` in the Settings node unless noted)**
| # | Item | Owner / source | Where it goes |
|---|---|---|---|
| 1 | Tripleseat lead form endpoint | Peter Lynch | Settings `tripleseatEndpoint` |
| 2 | Names, not IDs: venue and "How did you hear" go to Tripleseat as plain name strings (Showtime, 2026-12-07). Confirm the exact Tripleseat field names for both and that Tripleseat accepts the HubSpot option text as is | Peter Lynch | Settings `leadFieldMap` (`location_id`, `referral_source_other`) |
| 3 | Tripleseat Lead Form API verified from docs PDF 2026-12-07 (endpoint, JSON body, `custom_field_values_attributes`, errors). **Still open:** `location_id` is numeric in the docs (fill Settings `venueIdMap` name to ID or confirm names work), date format `DD-MM-YYYY` (confirmed by Showtime 2026-12-07, Settings `tripleseatDateFormat`), lead ID in response not documented | Tripleseat docs / Peter | Settings (`leadFieldMap`, `tripleseatDateFormat`), **Build Leads**, **Summarise Results**, **Create Tripleseat Lead** |
| 4 | Dropdown option text in Tripleseat for Budget Range and Flexible Wedding Date must match what n8n sends (Yes/No, and the HubSpot budget values) | Peter Lynch | Test lead |
| 5 | RESOLVED 2026-12-08: partner name property is `partners_name` | Showtime | Settings `partnerNameProperty` |
| 6 | HubSpot stored values for the venue checkboxes and "How did you hear" must equal the names Tripleseat expects | HubSpot properties API / Showtime | Test lead |
| 7 | Error email address (W18) and sender | Showtime | **Email Showtime** node (error workflow) |
| 8 | Sync status values (W19), type of `tripleseat_sync_date` (date vs date-time) | Anicca creates the properties | Settings `syncStatusValues`; `new Date().toISOString()` in **Summarise Results** (use `.slice(0, 10)` for a date property) |
| 9 | RESOLVED 2026-12-11 (Showtime email): one lead per submission for the primary venue (single choice, reworded 'Which venue are you most interested in?'). Optional multi-checkbox `wedding_enquiry_form__information_on_any_of_our_other_venues_if_yes_please_indicate_below` goes in Additional Information. Website activity: `enquiry_conversion_page` (hidden form field), `hs_analytics_first_url`, `hs_analytics_num_page_views`, `hs_analytics_num_visits`, `hs_analytics_source` | Showtime | Settings `additionalVenuesProperty`, `activityFields` |
| 10 | How `n8n_trigger` is set to true on form submit (hidden form field or a HubSpot workflow) | Anicca / Showtime | HubSpot side, see README |
| 11 | Email opt-in is not sent to Tripleseat | Agreed 2026-12-06: confirm with Showtime before adding | |

**Findings to tell Showtime**
- Budget option `#300+ per person` looks like a typo for `$300+ per person`. The flow passes the value through as text, so it works either way.
- Any test lead is created in live Tripleseat (no test mode). Sales should ignore it and it must be deleted afterwards (W31).

**2026-12-13 (Showtime email, Tanuj):** primary venue and additional venues properties removed from `propertiesToClear` (7 props now cleared) so the brochure automation can read them; Showtime clears the additional venues property in HubSpot. Other-venues checkbox: Showtime made the property's internal values equal its labels, so no label lookup node is needed (one was added and removed the same day). `Page enquired from` (`enquiry_conversion_page`) was reported empty: unresolved, check the property's internal name and that the form hidden field populates it.
