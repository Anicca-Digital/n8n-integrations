# Showtime Build Records

Resolved, instance-specific values for Showtime builds. **Only Showtime values belong here.** Never copy values from another client's records or from `shared/knowledge/05_Build_Records.md`. Leave a field empty until it is confirmed from Showtime's own systems.

---

## 1. HubSpot wedding enquiry → Tripleseat leads
*HubSpot project-app webhook → n8n → Tripleseat Lead Form API. 2 workflows: main + error handler. Status: v2 built (10 nodes, 4 Code nodes), validate-only. Not imported. Build Mon 7 to Wed 9 Dec 2026; walkthrough Fri 11 Dec; UAT 11, 14, 15 Dec; go-live Fri 18 Dec.*

**Workflow IDs**
| Workflow | ID |
|---|---|
| Showtime \| HubSpot Wedding Enquiry to Tripleseat Leads | |
| Showtime \| Error Handler | |

**Resolved (Tanuj Gupta, Showtime, email 2026-12-07)**
- Tripleseat public authentication key: stored by Showtime in n8n as credential `Query Auth account`.
- Custom fields created by Peter Lynch: Budget Range = `198881` (dropdown), Flexible Wedding Date = `198884` (dropdown Yes/No). In Settings `customFieldMap`.
- TripleSeat Web Lead source ID = `2`. In Settings `leadSourceId`.
- Partner's name goes into `additional_information`, followed by the couple's answer to the general information question.
- Only the first lead ID is written back to HubSpot.
- Error notification must name the venue whose lead failed, so the team can fix it by hand without duplicating the successful leads (the **Finish** node does this).

**Open items (`TODO` in the Settings node unless noted)**
| # | Item | Owner / source | Where it goes |
|---|---|---|---|
| 1 | Tripleseat lead form endpoint | Peter Lynch | Settings `tripleseatEndpoint` |
| 2 | Tripleseat `location_id` per venue (5) | Peter Lynch | Settings `venueLocationIds` |
| 3 | `referral_source_id` per "How did you hear" value (7) | Peter Lynch | Settings `referralSourceIds` |
| 4 | Tripleseat Lead Form API: field names, `custom_fields` format, date format, JSON vs form body, lead ID in response. **Docs page was unreadable in the build session (403): all unverified** | Tripleseat docs / Peter | Settings (`leadFieldMap`, `customFieldsKey`, `tripleseatDateFormat`), **Build Leads**, **Summarise Results**, **Create Tripleseat Lead** |
| 5 | Dropdown option text in Tripleseat for Budget Range and Flexible Wedding Date must match what n8n sends (Yes/No, and the HubSpot budget values) | Peter Lynch | Test lead |
| 6 | Internal name of the HubSpot property that holds the partner's name (if the form collects it) | Showtime | Settings `partnerNameProperty` |
| 7 | HubSpot internal option values for the venue checkboxes and "How did you hear" (can differ from labels) | HubSpot properties API / Showtime | Settings lookup-table keys |
| 8 | Error email address (W18) and sender | Showtime | **Email Showtime** node (error workflow) |
| 9 | Sync status values (W19), type of `tripleseat_sync_date` (date vs date-time) | Anicca creates the properties | Settings `syncStatusValues`; `new Date().toISOString()` in **Summarise Results** (use `.slice(0, 10)` for a date property) |
| 10 | One lead per venue confirmed by Sales (W30) | Showtime Sales | Build is per-venue as agreed |
| 11 | HubSpot project app: client secret, production webhook URL | Anicca / Showtime | Settings `hubspotClientSecret`, `webhookPublicUrl` |
| 12 | How `n8n_trigger` is set to true on form submit (hidden form field or a HubSpot workflow) | Anicca / Showtime | HubSpot side, see README |
| 13 | Email opt-in is not sent to Tripleseat | Agreed 2026-12-06: confirm with Showtime before adding | |

**Findings to tell Showtime**
- Budget option `#300+ per person` looks like a typo for `$300+ per person`. The flow passes the value through as text, so it works either way.
- Test leads are created in live Tripleseat and named `HSS test ...`. Sales should ignore them and delete them afterwards (W31).
