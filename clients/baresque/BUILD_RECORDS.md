# Baresque build records

Resolved IDs and instance facts for this client only. An export in `existing/` wins over anything here.

| Item | Value | Source |
|---|---|---|
| HubSpot portal | 21306972 | Yeran, 30 Nov |
| Sales Pipeline ID | 805555820 | Yeran, 30 Nov (matches live export) |
| New quote deal stage ID | 1185288086 | Yeran, 30 Nov. **Live export used 1185288085**: confirm |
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
- Confirm stage `1185288086` vs the live `1185288085`.
- Create the Jim2 OAuth2 credential; rotate the old Jim2 client secret.
- Which account manager(s) beyond `25028` for go-live and migration.
- Batch 1b: company and contact helpers, email logging, manual data fixes.
