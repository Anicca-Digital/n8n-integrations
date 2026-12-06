# Showtime Build Records

Resolved, instance-specific values for Showtime builds. **Only Showtime values belong here.** Never copy values from another client's records or from `shared/knowledge/05_Build_Records.md`. Leave a field empty until it is confirmed from Showtime's own systems.

---

## 1. HubSpot wedding enquiry → Tripleseat leads
*HubSpot project-app webhook → n8n → Tripleseat Lead Form API. 2 workflows: main + error handler. Status: v2 built (no Code nodes; v1 with Code nodes archived), validate-only. Not imported. Build Mon 7 to Wed 9 Dec 2026; walkthrough Fri 11 Dec; UAT 11, 14, 15 Dec; go-live Fri 18 Dec.*

**Workflow IDs**
| Workflow | ID |
|---|---|
| Showtime \| HubSpot Wedding Enquiry to Tripleseat Leads | |
| Showtime \| Error Handler | |

**Open items (all are `TODO` in the Settings node unless noted)**
| # | Item | Owner / source | Where it goes |
|---|---|---|---|
| 1 | Tripleseat lead form endpoint and public key | Peter Lynch (due Mon 7 or Tue 8 Dec) | Settings `tripleseatEndpoint`; key in credential `Showtime Tripleseat Lead Form Key` |
| 2 | Tripleseat `location_id` per venue (5) | Peter Lynch | Settings `venueLocationIds` |
| 3 | Web lead source ID | Showtime | Settings `leadSourceId` |
| 4 | `referral_source_id` per "How did you hear" value (7) | Peter Lynch | Settings `referralSourceIds` |
| 5 | Internal names of the two new custom fields (flexible date, budget per person; event fields, "add to lead object" ticked) | Peter Lynch | Not yet used. Both values go into `additional_information` as text. Switch to the fields in the Lead Fields node |
| 6 | Tripleseat Lead Form API field names, date format, response shape | **Tripleseat docs page could not be read in this session (403).** Field names (`lead[first_name]`, `location_id`, `lead_source_id` ...), `MM/DD/YYYY` date and the lead-ID field in the response are unverified | Confirm in Lead Fields, Create Tripleseat Lead (body is sent as JSON), Read Lead Result, Settings `tripleseatDateFormat` (Luxon tokens, e.g. MM/dd/yyyy) |
| 7 | HubSpot internal option values for the venue checkboxes and "How did you hear" (can differ from labels) | HubSpot properties API / Showtime | Settings lookup-table keys (`venueLocationIds`, `referralSourceIds`) |
| 8 | Error email address (W18) and sender | Showtime | **Build Alert Email** node (error workflow) |
| 9 | Sync status values (W19) and type of `tripleseat_sync_date` (date vs datetime) | Anicca creates the properties | Status words `synced`, `partial`, `failed` are typed in **All Leads Created?**, **Not Half-Synced?** and the two **Update HubSpot** nodes. Date vs date-time: `$now.toISO()` vs `$now.toISODate()` in **Update HubSpot: Synced** |
| 10 | One lead per venue confirmed by Sales (W30) | Showtime Sales | Build is per-venue as agreed |
| 11 | HubSpot project app: client secret, production webhook URL | Anicca / Showtime | Settings `hubspotClientSecret`, `webhookPublicUrl` |
| 12 | How `n8n_trigger` is set to true on form submit (hidden form field or a HubSpot workflow) | Anicca / Showtime | HubSpot side, see README |
| 13 | Email opt-in is not sent to Tripleseat | Agreed 2026-12-06: confirm with Showtime before adding | |

**Findings to tell Showtime**
- Budget option `#300+ per person` looks like a typo for `$300+ per person`. The flow passes the value through as text, so it works either way.
- Test leads are created in live Tripleseat and named `HSS test ...`. Sales should ignore them and delete them afterwards (W31).
