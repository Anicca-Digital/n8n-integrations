# Baresque build records

Resolved IDs and instance facts for this client only. An export in `existing/` wins over anything here.

| Item | Value | Source |
|---|---|---|
| HubSpot portal | 21306972 | Yeran, 30 Nov |
| Sales Pipeline ID | 805555820 | Yeran, 30 Nov (matches live export) |
| New quote deal stage ID | 1185288085 (Prospect) | HubSpot stage list, 3 Dec. 1185288086 is Booked |
| HubSpot credential | `BAR001:Baresque Prod HubSpot (App Token)` (`hubspotAppToken`) | live exports |
| Jim2 credential | `BAR001:Baresque Jim2 (OAuth2 client credentials)` (`oAuth2Api`), **to be created or picked** | placeholder |
| Jim2 base URL | `https://baresque.jim2.cloud:28443/Jim_bg/api/v1/` (reads); token `.../Jim_bg/token`, scope `view` | live exports |
| Data table: quote run log | `Jim2 HubSpot Quote Sync Trackng` (`1JOiHTbDtfbQtgu9`) | live export |
| Data table: job run log | `Jim2 to HS Job Sync Tracking` (`q9xRNSfCNKOM3eRt`) | live export |
| Data table: worker errors | `Midnight Sync Tracking Errors` (`O6KAnrHWmeiU95nK`) | live export |
| Live helper kept: Create HubSpot Company | `fg9pEC8k7f7WTcFG` | live export |
| Live helper kept: Data - Associate Contacts to single Company | `yGR21ub9alhhAliG` | live export |
| n8n host (live) | `n8n.srv1204236.hstgr.cloud` (inferred from webhook health) | portal screenshots |
| Error handler | exists on instance; ID set by hand on each workflow | Yeran, 30 Nov |

## Open items
- Stage default is Prospect (1185288085); becomes the fallback once stage follows Jim2 status.
- Create the Jim2 OAuth2 credential; rotate the old Jim2 client secret.
- Which account manager(s) beyond `25028` for go-live and migration.
- Batch 1b: company and contact helpers, email logging, manual data fixes.

## Decisions (Yeran, 3 Dec 2026)
| Decision | Detail | Effect on the build |
|---|---|---|
| Contact is the **To address** of the quote email (not the Jim2 `attn` name) | Matches workshop 2. CC is the Baresque team. | Contact association stays in the email flow only. The nightly sync does not guess a contact. Email flow to be changed to use To addresses only and to ignore CC and internal domains. |
| Deal stage **follows the Jim2 status** automatically | Matches the design. Stages are set by Jim2. | New fix in batch 2: Jim2 status to HubSpot stage mapping, written by n8n. Needs the status strings, the stage IDs, and a rule for Closed Lost set in HubSpot. |

### Open questions from these decisions
- HubSpot Sales Pipeline stage IDs for Prospect, Booked, Sent, Estimate, Est. Comp., ACCEPTED, Closed Won, Finish (if approved, W49), Closed Lost.
- The real Jim2 quote status strings (read from the API, not assumed).
- If sales marks a deal Closed Lost in HubSpot, should n8n leave it there? (Recommended: yes.)
- Internal email domains beyond `@baresque.com.au` (Botton + Gardiner, Func, Zintra).
- Several external To addresses: associate all, or the first only?
- Create a HubSpot contact when the To address is not found, or only associate existing contacts?

## HubSpot Sales Pipeline stages (portal 21306972, pipeline 805555820), from the stage list on 3 Dec 2026
| Stage | Stage ID | Probability | Deals | Notes |
|---|---|---|---|---|
| Prospect | 1185288085 | 40% | 2,034 | First stage. Where the live sync puts every new quote. 1 logic rule |
| Booked | 1185288086 | 60% | 50 | 1 logic rule |
| Sent | 1185288088 | 90% | 704 | 1 logic rule |
| Estimate | 1333718182 | 20% | 3 | |
| Est. Comp. | 1333718183 | 20% | 2 | |
| ACCEPTED | 1333718184 | 20% | 3 | |
| Closed Won | 1185288089 | Won 100% | 266 | |
| Finished | 1505244321 | Won 100% | 0 | Toggle looks switched off. Pending W49 (JJ) |
| Closed Lost | 1185288090 | Lost 0% | 4 | |

Total about 3,066 deals. Moving stages in bulk may trigger HubSpot workflows or the "logic rules": check before switching on.

## More decisions (Yeran, 3 Dec 2026)
- Closed Lost set in HubSpot is never overwritten by n8n.
- Several external To addresses: associate all.
- Missing To contact: create it.
- Other internal email domains: not handled (keep the `@baresque.com.au` filter).
- Stage default for new quote deals stays Prospect (1185288085) until stage-from-status replaces it.
