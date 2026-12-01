# Strategy: three revenue streams, one niche, $25 budget

## The core idea

Pick one customer and sell three things to them: **local service businesses**
(roofers, plumbers, landscapers, cleaners, HVAC, electricians, detailers,
pressure washers). They make good customers for a few reasons:

- They have money and a clear way to measure return: one extra job pays a $400 website off many times over.
- Many of them are underserved. Clutch's 2025 survey found ~17% of small businesses
  still have **no website**, and 28% of those have **no online presence at all**.
  Many more have a broken Wix site from 2016 or only a Facebook page.
- They buy simple tools. Etsy already carries contractor estimate, invoice and job-cost
  spreadsheet bundles at **$20–$140**, which shows people pay for them.
- They're easy to reach. They're listed on Google Maps with a phone number, and they hang out in
  Facebook groups and trade subreddits.

The three streams feed each other:

```
  Stream 3: FREE TOOLS + SHORT VIDEOS (traffic, trust, SEO)
        │                         │
        ▼                         ▼
  Stream 2: $19–$49 TEMPLATES   Stream 1: $399 WEBSITES + $39/mo CARE PLAN
  (passive, scales to ∞)        (cash now, recurring revenue)
        └──── template buyers are warm leads for websites ────┘
```

---

## Stream 1: "Website in 48 hours" for local trades (cash engine)

**Offer:** a fast, mobile-first, one-page website with click-to-call, a quote form,
a Google-reviews section and local SEO markup. **$399 setup + $39/month** for hosting,
edits and Google Business Profile upkeep. Alternative: $0 down and $79/mo with a 12-month minimum.

**Why it works with $0 hosting:** sites are static HTML, hosted free on Cloudflare Pages
or GitHub Pages. Each client costs you about **$0/month**, so the $39 is almost all profit.
The client buys their own domain (~$10–12/yr) in their own name.

**The sales trick: show a finished site first.** Before you contact a business, build their
site with `stream1-websites/build.py` (about 10 minutes with the JSON file) and deploy it to a demo URL.
Then message them: *"I already built you a new site, here's the link. If you like it, it's
yours for $399."* Showing a finished site works much better than asking "do you need a website?"
(many owners say no to that question because they feel Google/Facebook covers them).

**Unit economics**
| Item | Value |
|---|---|
| Setup fee | $399 |
| Monthly care plan | $39 |
| Your cost per client | ~$0 (free static hosting) |
| Time per site | 1–2 hrs with the generator |
| 10 clients after 90 days | $3,990 one-time + **$390/mo recurring** |

**How it scales:** after about 10 clients, raise to $599 and/or hire a VA to do lead research
and demo builds from the JSON template. The generator already makes it a fill-in-the-blanks job.

Everything you need is in [`stream1-websites/`](stream1-websites/): the generator, 3 sample
demo sites, the outreach playbook and scripts, a lead tracker, an onboarding questionnaire and a
service agreement template.

---

## Stream 2: Spreadsheet templates for trades (passive product)

**Products (already built, see [`stream2-templates/`](stream2-templates/)):**
1. **Contractor Estimate & Invoice Kit** (.xlsx, works in Google Sheets): line items,
   markup %, tax, deposit, balance due, all calculated automatically. **$19**
2. **Job Profit Tracker**: estimated vs. actual cost per job, profit and margin per job,
   and a summary dashboard. **$24**
3. **Contractor Business Bundle**: both plus a Client & Lead log. **$39** (your main seller;
   the single products make the bundle look like a deal)

**Where to sell:**
- **Gumroad**: free to start, ~10% + $0.50 per sale. Launch here on day 1 for $0.
- **Etsy**: $0.20 per listing, 6.5% transaction fee, ~3% + $0.25 processing, and it brings
  its own buyers. Check etsy.com for a new-shop setup fee in your region before opening.
- **Your own site** (Stream 3 hub) links to Gumroad.

**Realistic expectations:** Etsy digital is crowded. Generic planners are a red ocean, but
*trade-specific* templates (a "Pressure Washing Estimate Template" or "Landscaping Job Tracker")
face much less competition per keyword. The script generates trade-specific variants from a
single file, so you can list **10 trade versions × 3 products = 30 listings for $6** on Etsy.
More listings means more keyword coverage, which means more sales.

**Unit economics:** $39 bundle minus ~$4.50 in fees = **~$34.50 profit per sale, 0 marginal cost.**
One bundle sale pays back the entire $25 budget.

---

## Stream 3: Free tools + short-form content (traffic engine)

**What's built (see [`site/`](site/)):** a static hub website with:
- **Google Review QR Code Generator.** Every local business wants more Google reviews.
  Free tool → they print the QR on receipts/trucks → they see your "Need a website?" CTA.
- **Job Markup & Profit Calculator.** Contractors search for "markup vs margin calculator".
  Free tool → CTA for the Job Profit Tracker template.
- The agency landing page (pricing, demo gallery, contact) and a templates page.

**Distribution with $0 ads:**
- **Short videos** (TikTok / YouTube Shorts / Reels): 30 scripts are ready in
  [`stream3-content/video-scripts.md`](stream3-content/video-scripts.md). Format: screen recording + voiceover,
  "I rebuilt this plumber's website in 10 minutes", "Markup vs margin is costing you money".
  The "before/after website" format is reliable for this niche.
- **Facebook groups and Reddit** (r/smallbusiness, r/Contractor, r/lawncare, r/pressurewashing):
  answer questions and give the tools away free. Follow each community's self-promotion rules.
- **SEO:** the tool pages target long-tail searches ("google review qr code generator free",
  "contractor markup calculator").

**Monetization:** traffic goes into Stream 1 (high ticket) and Stream 2 (low ticket). Later
you can add affiliate links (e.g., invoicing software, Google Workspace) once the traffic exists.

---

## Budget: $25

| Item | Cost | Required? |
|---|---|---|
| Domain for your hub (.com on Cloudflare Registrar, at-cost) | ~$10.50/yr | Recommended. A free `*.pages.dev` works on day 1 |
| Etsy listings (first 30 trade variants) | $6.00 | Optional. Start on Gumroad free |
| 100 business cards / door-hanger flyers (Vistaprint deal or library printer) | ~$8.50 | Optional, for walk-ins |
| Hosting (Cloudflare Pages / GitHub Pages) | $0 | |
| Gumroad, Stripe Payment Links, Formspree free tier, Canva free | $0 | |
| **Total** | **~$25** | |

**Break-even point:** 1 template bundle sale ($34.50 net) **or** the first website client ($399).

---

## 30-day execution plan

**Week 1: Set up (≈6 hrs)**
- [ ] Rename the brand in `brand.json`, run `python3 build_all.py`
- [ ] Deploy `site/` to Cloudflare Pages (see `DEPLOY.md`), buy the domain
- [ ] Create Gumroad and upload the 3 products (listing copy is ready in `stream2-templates/listings.md`)
- [ ] Create a Stripe account and make Payment Links for $399 setup and the $39/mo subscription
- [ ] Find 30 leads in your area (playbook in `stream1-websites/OUTREACH.md`)

**Week 2: First sales push (≈10 hrs)**
- [ ] Build 10 demo sites from leads with weak or no websites, and deploy them
- [ ] Contact all 10 (call, then text/email the link, then walk in). Track everything in `leads.csv`
- [ ] Post 1 short video per day from the script list
- [ ] Open the Etsy shop and list the trade variants

**Week 3: Follow up and close**
- [ ] Day-3 and day-7 follow-ups to every demo lead
- [ ] 10 more demos
- [ ] Answer 3 questions/day in contractor communities, using the free tools as the hook

**Week 4: Review**
- [ ] Track revenue vs. spend in `ledger.csv`. Double down on whichever channel closed.
- [ ] Ask every client for a testimonial and a referral (offer $50 or one month free per referral)

## KPIs to watch
| Metric | Target by day 30 |
|---|---|
| Demo sites sent | 20 |
| Reply rate on demos | ≥ 20% |
| Website clients closed | 1–3 |
| Template sales | 5+ |
| Videos posted | 20+ |
| **Net profit** | **> $0 (goal: $500+)** |

## Risks and honest caveats
- **Nothing here is passive at first.** Stream 1 means talking to business owners. It is also the fastest path to real money.
- Income figures online (from Etsy and Gumroad "gurus") are mostly anecdotal and come from people selling courses. The plan assumes modest numbers.
- **Outreach rules:** contact businesses one at a time and personally. Commercial email must follow
  CAN-SPAM (real name and address, honor opt-outs). Don't mass-text: the TCPA restricts
  automated texts. Calling a business line or walking in is the safest route.
- Demo sites use the business's publicly listed name/phone only to show them a preview. Keep them
  `noindex` (the generator does this by default) and take them down if the owner says no.
- Taxes: track everything in the ledger. Self-employment income must be reported.
