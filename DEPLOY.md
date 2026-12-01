# Deployment: go live for $0 (plus an optional ~$10 domain)

Every service below needs **you** to create the account. They all require a human sign-up and
payout details. Total time: about 1–2 hours.

## 1. Personalize (5 min)
Edit `brand.json` (name, email, phone, city, prices), then:
```bash
pip install openpyxl     # only needed for the spreadsheet products
python3 build_all.py
```
Commit and push. The `site/` folder is the finished website.

## 2. Host the site on Cloudflare Pages (free, works with private repos)
1. dash.cloudflare.com → sign up (free) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Pick this repo. Settings:
   - Build command: *(leave empty)*
   - Build output directory: `site`
3. Deploy. You get `https://<project>.pages.dev` right away, which is fine for day 1.
4. Optional, ~$10.50/yr: **Domain Registration → Register** a .com (Cloudflare sells at cost), then
   Pages project → **Custom domains** → add it. Update `site_url` in `brand.json` and rebuild.

*Alternative:* GitHub Pages also works (Settings → Pages → deploy from branch, `/site` folder isn't
selectable, so use the included workflow `.github/workflows/pages.yml`). GitHub Pages on a
**private** repo requires a paid GitHub plan, which makes Cloudflare the $0 option.

## 3. Contact form → your inbox (free)
1. formspree.io → sign up → New form → copy the ID (the part after `/f/`).
2. Put it in `brand.json` → `"formspree_id": "abcd1234"` → rebuild and push.
   Free tier is 50 submissions/month. Until you set it, the forms fall back to `mailto:`.
   Client sites use the same form by default. Give each paying client their own Formspree form
   (set `"form_action"` in their JSON).

## 4. Take payments: Stripe Payment Links (no monthly fee, ~2.9% + 30¢)
1. stripe.com → activate account (needs bank account and SSN/EIN for payouts).
2. **Product catalog → Add product:** "Website Setup" $399 one-time → **Create payment link**.
3. Add product: "Website Care Plan" $39/month recurring → payment link.
4. Optional: "$0 Down Website Plan" $79/month.
5. Paste the links into `brand.json` (`stripe_setup_link`, `stripe_care_link`) for your records,
   and text or email them to clients when they say yes.

## 5. Sell templates on Gumroad (free, fee per sale)
1. gumroad.com → sign up → connect payout.
2. Upload from `stream2-templates/dist/Contractor/`: the bundle `.zip` ($39) and both singles ($19 / $24).
3. Copy the product URLs into `brand.json` → rebuild so the site's Buy buttons link correctly.
Full listing copy is in `stream2-templates/listings.md`.

## 6. Etsy (optional, week 2)
Open a shop, list the 11 trade bundles from `stream2-templates/dist/*/`. Check etsy.com for any
new-shop setup fee in your country first. If there is one, stay on Gumroad until the first few sales
come in.

## 7. Deploying a paying client's site
```bash
# in their JSON: "demo": false, "url": "https://theirdomain.com", real reviews, their form_action
python3 stream1-websites/build.py stream1-websites/clients/their-biz.json --out clients-live
```
Create a **new Cloudflare Pages project** by direct upload (drag the `clients-live/their-biz` folder in),
add their domain under Custom domains, and point their Google Business Profile website field to it.
Each client project is free.

## 8. Get found
- Google Search Console (free): add your domain, submit `sitemap.xml`.
- Create a Google Business Profile for *your own* web-design business (service-area business,
  no address shown). Ask every client for a review.
