# Jim2 Web API (what the build needs)

Source: Jim2 Web API help for Jim2 version **4.6.9882.203** (jim2help.happen.biz). Baresque's version has not been checked. JSON:API style. Authentication is via the `token` endpoint. Baresque's Jim2 licences are managed by Selina, who is re-sending the login instructions.

## Endpoints used

| Need | Endpoint | Methods | Notes |
|---|---|---|---|
| Quotes | `api/v1/quotes` | GET, PATCH | Includes: comments, customer, from, ship, stock |
| Jobs | `api/v1/jobs` | GET, POST, PATCH | Includes: comments, contract, customer, from, ship, stock, labour |
| Products | `api/v1/stock` | GET only | Read only. Prices at `stock/{stockno}/prices`, quantities at `stock/{stockno}/qtybylocations` |
| Customers | `api/v1/cardfiles` | GET | Contacts under a card at `cardfiles/{cardno}/contacts` |
| Create job | `api/v1/jobcreate` | POST | Listed in the index, not read. Baresque users create jobs from accepted quotes inside Jim2 (Create Job). |
| Custom endpoints | `api/v1/custom/{endpoint}` | | Defined per Jim2 install |

`api/v1/items` is item codes such as SALE. It is not the product catalogue.

## Quotes (`Quote`, identifier `quoteno`)

Attributes seen: `Status`, `Priority`, `ProbabilityPcnt`, `Type`, `CustRef`, `OurRef`, `ItemDesc`, `InvoiceDesc`, `dateIn` (read-only), `DateReq`, `DateValid`, `JobNo`, `ProjectNo`, `RejectionReasonNo`, `BranchCode`, `SubBranchCode`, `totalTF`, `totalTP`, and `quoteDetails.customer.attn`, `quoteDetails.customer.name` (both read-only).

Relationships: `customer` (CardFile), `from` (CardFile), `ship`, `stock` (quote lines), `comments`.

Decided mapping (Workshop 2):
- Contractor = Jim2 **Customer** field. Designer = Jim2 **From** field. A Jim2 card is a company with individual contacts under it. One quote can have several contractor contacts.
- The HubSpot contact is the address the quote was emailed to (To). CC is the Baresque team.
- Jim2 Priority marks a **second tender**. The project name ties quotes together. Which Jim2 field holds the project name is **not confirmed** (candidates: `ItemDesc`, or the project via `ProjectNo` and `contract.id`). Ask Selina.
- Brand: Jim2's **branch** field (`BranchCode`) identifies the brand.

Writable via PATCH (documented example): `Status`, `Priority`, `ProbabilityPcnt`, `CustRef`, `OurRef`, `InvoiceDesc`, `FaultDesc`, `HeaderText`, `FooterText`, `SerialNo`, `DateReq`, `DateValid`, `BranchCode`, `SubBranchCode`, `TaxInc`. So **`DateReq` (Required date) is writable**. Whether Baresque's version and API user allow it is still to confirm with Jim2 support (W24).

Filters useful for sync: `lastModified`, `dateIn`, `status`, `isActive` (not CANCEL, REJECTED or ACCEPTED), `isFinished` (REJECTED or ACCEPTED), `accountManager.id`, `branchCode`, `customer.id`, `from.id`, `contract.id`, `custRef`, `dateRequired`, `priority`, `type`, `sourceName`, `sourceValue`.

Do not copy `FooterText` into HubSpot. It holds long terms and conditions.

## Jobs (`Job`, identifier `jobno`)

Attributes: `Status` (for example `FINISH`), `Type`, `CustRef`, `ItemDesc`, `DateDue`, `quoteNo` (read-only, the quote the job was created from), `prevJobNo`, `BranchCode`, `dateIn` (read-only).

Filters: `quote.id`, `createdFromQuote`, `lastModified`, `Status`, `isActive`, `isFinished`, `isInvoiced`, `customer.id`, `from.id`, `contract.id`.

`quoteNo` is what WF07 should link on (one job to one quote). Check whether the existing sync used it.

## Products (`api/v1/stock`)

Read only. Fields include stock code, description, short and detailed descriptions, active flag, list prices, stock groups, manufacturer part number and barcode. Filters include last modified, active, stock code and stock group, so a daily sync can fetch only changes and can be limited to agreed groups.

Jim2 holds one stock code per design with colours as **attributes**. Quote and job stock lines expose attributes (for example Colour), but the Stock resource itself does not list attribute values in the docs. How colour variants reach Shopify is the biggest unknown behind the product-sync estimate. Ask Selina for a sample response for one real product.

## Known limits and checks

- The SOW says Quote Total, Account Manager and several dates are not available from the API, but the 4.6.9882.203 docs list `totalTF`, `totalTP` and an `accountManager.id` filter. Test on Baresque's instance.
- Respect Jim2 rate and permission limits. Use `lastModified` filters rather than reading everything each night.
- Only PATCH what you must. Never PATCH a quote's `Status` from HubSpot: statuses and associations stay in Jim2.
