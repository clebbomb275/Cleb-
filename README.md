# Crewline: three revenue streams for local service businesses, on a $25 budget

There is one customer: local trades (roofers, plumbers, lawn care, cleaners, HVAC…). There are three
ways to earn from them, and each one feeds the others:

| # | Stream | Price | Speed to first $ | Scales by |
|---|---|---|---|---|
| 1 | **Websites in 48 hrs** with a care plan | $399 + $39/mo | Days | Recurring revenue, then hire a VA |
| 2 | **Spreadsheet templates** for 11 trades | $19–$39 | 1–3 weeks | Infinite copies, Etsy keywords |
| 3 | **Free tools + short videos** | $0 (traffic) | Ongoing | SEO and content compound |

Start with **[STRATEGY.md](STRATEGY.md)** for the research, the economics and the 30-day plan.

## What's in the repo (all built and working)

```
brand.json                    ← edit your name/email/prices here, then run build_all.py
build_all.py                  ← rebuilds everything
STRATEGY.md                   ← the plan
DEPLOY.md                     ← step-by-step go-live (Cloudflare Pages, Stripe, Gumroad, Formspree)
ledger.csv                    ← track spend vs. revenue

stream1-websites/
  build.py                    ← JSON → finished client website (mobile, click-to-call, SEO schema)
  clients/*.json              ← 3 fictional sample businesses (your portfolio)
  OUTREACH.md                 ← finding leads, call/text/email scripts, objections, closing
  ONBOARDING.md · AGREEMENT.md · leads.csv

stream2-templates/
  make_templates.py           ← generates the products
  dist/<Trade>/               ← 11 trades × (Estimate & Invoice Kit, Job Profit Tracker, Lead Log, Bundle.zip)
  listings.md                 ← Gumroad + Etsy titles, descriptions, 13 tags per trade

stream3-content/
  video-scripts.md            ← 30 short-video scripts and the community playbook

site_src/ → site/             ← your hub website (deploy site/)
  index.html                  ← agency landing page, pricing, demo gallery, lead form
  templates.html              ← template sales page
  tools/review-qr.html        ← FREE Google Review QR code generator (lead magnet)
  tools/markup-calculator.html← FREE markup vs margin calculator (lead magnet)
  demos/<client>/             ← generated client sites
```

## Quick start
```bash
pip install openpyxl
python3 build_all.py
python3 -m http.server -d site 8000     # preview at http://localhost:8000
```

New prospect → demo site in about 10 minutes:
```bash
python3 stream1-websites/build.py --new "Mike's Pressure Washing"
# edit stream1-websites/clients/mikes-pressure-washing.json
python3 build_all.py && git add -A && git commit -m "demo: mike's" && git push
```

## Things only you can do
Create the accounts (Cloudflare, Stripe, Gumroad, Formspree, Etsy), buy the domain, and talk to business owners.
Everything else is built. See [DEPLOY.md](DEPLOY.md).
