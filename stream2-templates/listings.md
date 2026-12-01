# Stream 2: listing copy, pricing and launch checklist

## Products and prices
| Product | File | Gumroad | Etsy |
|---|---|---|---|
| Estimate & Invoice Kit | `[Trade] Estimate & Invoice Kit.xlsx` | $19 | $14.99 (on "sale" from $24.99) |
| Job Profit Tracker | `[Trade] Job Profit Tracker.xlsx` | $24 | $17.99 |
| **Business Bundle** (all 3 + lead log) | `[Trade] Business Bundle.zip` | **$39** | **$29.99** |

Etsy shoppers expect a "sale" price, so set a ~40% off promotion permanently. Gumroad buyers come
from your own content, so they pay full price.

Generate them with: `python3 make_templates.py --all-trades` → `dist/<Trade>/`

## Gumroad (day 1, $0)
1. gumroad.com → sign up → Products → New → **Digital product**.
2. Upload the `.zip` (bundle) or the `.xlsx` (singles). Use the copy below.
3. Cover image: 1280×720. Screenshot the Dashboard tab with example data, add a title in Canva (free).
4. Turn on "Allow customers to pay what they want" with a minimum of the list price. A few people tip.
5. Add a **discount code** `CREW10` for 10% off to use in your videos.
6. Paste each product URL into `brand.json` → re-run `python3 build_all.py` so the site links to them.

## Etsy (week 2, $0.20 per listing)
- Category: *Paper & Party Supplies → Paper → Calendars & Planners* or *Templates*.
- Listing type: **Digital**. Upload the file (Etsy max 5 files, 20 MB each).
- **13 tags, each ≤ 20 characters.** Use the trade-specific tags below.
- Upload 5+ images: (1) title mockup, (2) Estimate tab, (3) Invoice tab, (4) Dashboard tab,
  (5) "Works in Excel & Google Sheets" + "Instant download".
- Make one listing per trade (11 trades × bundle = 11 listings = $2.20). Add singles later.

---

## Listing copy: Bundle (swap [Trade] for the trade)

**Title (Etsy, ≤140 chars):**
`[Trade] Business Bundle, Estimate Template, Invoice Template, Job Profit Tracker, Excel & Google Sheets, Small Business Spreadsheet`

**Gumroad title:** `The [Trade] Business Bundle: Estimates, Invoices & Job Profit Tracker`

**Description:**
> Stop guessing whether a job made money.
>
> The [Trade] Business Bundle has three ready-to-use spreadsheets built for owner-operators.
> They work in **Excel, Google Sheets and Apple Numbers**. No subscription, no software to learn.
>
> **📄 Estimate & Invoice Kit**
> • Enter your cost and the markup is added automatically
> • Tax, deposit and totals calculate live
> • One click turns the estimate into an invoice that tracks payments and balance due
> • Your logo/name on every page, prints cleanly to PDF
>
> **📈 Job Profit Tracker**
> • Log price vs. actual labor, materials and costs per job
> • Profit and margin per job, with money-losing jobs highlighted in red
> • Dashboard: total revenue, profit, average margin, unpaid jobs, profit by month chart
> • Built-in markup vs. margin calculator (a 30% markup is only a 23% margin!)
>
> **📇 Lead & Client Log**
> • Track every call and quote, with follow-ups due highlighted
> • See your close rate and which lead source (Google, referrals, Facebook) brings the most work
>
> **Pre-filled with [Trade] line items.** Edit anything.
>
> ✅ Instant digital download · ✅ Lifetime use · ✅ Step-by-step "How to use" tab in every file
>
> *This is a digital product. No physical item will be shipped.*

## Listing copy: Estimate & Invoice Kit
**Title:** `[Trade] Estimate Template and Invoice Template, Excel & Google Sheets, Auto-Calculating Quote Form with Markup, Tax & Deposit`
**Hook:** "Send a professional estimate in 5 minutes and turn it into an invoice with one click."

## Listing copy: Job Profit Tracker
**Title:** `[Trade] Job Profit Tracker, Job Costing Spreadsheet, Small Business Profit Dashboard, Excel & Google Sheets Template`
**Hook:** "Find out which jobs actually make you money, and which ones you're doing for free."

---

## Etsy tags (13 per listing, ≤20 chars each)

**Universal (use 5–6):** `estimate template` · `invoice template` · `job tracker` · `google sheets` ·
`excel template` · `small business` · `job costing` · `contractor invoice` · `profit tracker` · `quote template`

**Trade-specific (use 7–8):**
| Trade | Tags |
|---|---|
| Roofing | roofing estimate, roofer invoice, roofing business, roof quote, roofing template, roofer gift, roof contractor |
| Plumbing | plumbing estimate, plumber invoice, plumbing business, plumber template, plumbing quote, plumber gift |
| Landscaping | lawn care invoice, landscaping estimate, lawn care business, landscape quote, mowing business, lawn tracker |
| Pressure Washing | pressure washing, power washing, washing estimate, pressure wash quote, soft wash business |
| Cleaning | cleaning invoice, cleaning business, house cleaning, cleaning estimate, maid service, cleaning quote |
| HVAC | hvac invoice, hvac estimate, hvac business, hvac technician, hvac template, heating and cooling |
| Electrical | electrician invoice, electrical estimate, electrician gift, electrical business, electrician quote |
| Painting | painting estimate, painter invoice, painting business, painting quote, painter template |
| Handyman | handyman invoice, handyman estimate, handyman business, handyman quote, repair invoice |
| Auto Detailing | detailing invoice, car detailing, detailing business, detail quote, mobile detailing |
| Contractor | contractor estimate, construction invoice, general contractor, bid template, construction estimate |

## Making listing images (free)
```bash
# Fill the example row with realistic numbers first, then:
soffice --headless --convert-to pdf "dist/Roofing/Roofing Job Profit Tracker.xlsx"
pdftoppm -png -r 110 "Roofing Job Profit Tracker.pdf" preview
```
Then drop the PNGs into a Canva "Etsy listing" template (free) with a laptop/tablet mockup frame.
