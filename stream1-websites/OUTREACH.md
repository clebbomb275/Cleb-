# Stream 1 playbook: finding, pitching and closing website clients

## 1. Find leads (30 min → 30 leads, $0)

Search Google Maps for `[trade] near [your town]`: roofer, plumber, landscaping,
pressure washing, house cleaning, HVAC, electrician, auto detailing, junk removal, tree service,
fencing, painter, handyman.

**A good lead has:**
- ⭐ **10+ Google reviews and a 4.3+ rating.** The business is real and busy, so it can pay.
- 🚫 **No website button**, *or* a website that's broken, not mobile-friendly, or a bare Facebook page.
- 📞 A phone number listed.

Put each one in `leads.csv` (columns are already set up). Add the status column as you go:
`new → demo_built → contacted → replied → call_booked → won / lost`.

> Skip franchises and businesses with polished sites. Your best prospects are the
> owner-operators with 40 great reviews and no website.

## 2. Build the demo (10–20 min each)

```bash
python3 build.py --new "Mike's Pressure Washing"
# edit clients/mikes-pressure-washing.json: phone, city, services, colors
python3 build.py clients/mikes-pressure-washing.json
```

- Use their **real** public info only: name, phone, city, the services they list on Google.
- Reviews: paste 2–3 of their actual Google reviews, *with the reviewer's first name*, or leave
  `"reviews": []` and the section hides itself. **Never invent reviews for a real business.**
- Pick a `color` that matches their truck or logo (check their Google photos).
- Deploy (push to git and Cloudflare rebuilds). The demo lives at
  `https://YOURDOMAIN/demos/mikes-pressure-washing/`. It is `noindex` with a "Preview" banner.

## 3. Reach out: call first, then text, then walk in

**Phone script (best conversion):**
> "Hi, is this Mike? My name's ___, I'm local here in ___. Quick one: I noticed you've got
> 47 great reviews on Google but no website, so I went ahead and built you one as a sample.
> No charge to look. Can I text you the link?"

If yes, text right away:
> "Hi Mike, it's ___. Here's the site I built for you: [link]. It has click-to-call and a quote
> form that would send leads straight to your phone. If you like it, it's yours for $399 and I
> handle hosting and edits for $39/mo. If not, no worries, I'll take it down."

**Email (when you only have an email), sent one at a time, never bulk:**
> **Subject:** Built a website for [Business Name]
>
> Hi [Name],
>
> I came across [Business Name] on Google. 47 reviews at 4.9 stars is impressive. I noticed
> there's no website, so people searching "[trade] in [city]" find your competitors first.
>
> I built you a sample site you can look at here: [link]
>
> If you like it, I can make it live on your own domain this week for $399 (hosting and updates
> are $39/mo after that). If it's not for you, just reply "no thanks" and I'll delete it.
>
> [Your name] · [your phone] · [your mailing address]
> Reply "stop" and I won't email again.

*(The footer with your name, address and opt-out is a CAN-SPAM requirement for commercial email.)*

**Walk-in (shops, salons, detailers, restaurants):** show the demo on your phone. It's the
most persuasive option because they see it immediately.

**Facebook / Instagram DM:** same as the text message. Keep it short and lead with the link.

## 4. Follow up (most deals close here)
| Day | Action |
|---|---|
| 0 | Call → text link (or email) |
| 3 | "Hey Mike, did you get a chance to look at the site? Happy to change colors/photos." |
| 7 | "Last one from me. I'll leave the preview up until Friday, then take it down." |
| 30 | Optional: "Still happy to set that site up if the timing's better now." |

## 5. Handling objections
| They say | You say |
|---|---|
| "I get enough work from word of mouth." | "Love that. The site is mainly for the people your customers refer: they Google you before they call. Right now they find nothing." |
| "I have Facebook." | "Keep it! Google shows websites first, and not everyone has Facebook. This links to your page." |
| "Too expensive." | "One job pays for it. Or $0 down and $79/mo, cancel after a year." |
| "My nephew is doing one." | "No problem. If it falls through, this one's ready to go today." |
| "Can you change X?" | "Yes, that's included. What would you like?" → this is a buying signal, close it. |

## 6. Close and onboard
1. Send the Stripe Payment Link for the $399 setup (or the $79/mo option).
2. Send `ONBOARDING.md` questions (logo, photos, exact services, hours, service area).
3. Have them buy their domain in **their own name** (Cloudflare/Namecheap ~$10–12/yr) and add you
   as a user, or walk them through it on a call.
4. Set `"demo": false`, add `"url"`, rebuild, and deploy it as its own Cloudflare Pages project on their domain.
5. Set up their **Google Business Profile** website link → the new site.
6. Start the $39/mo subscription (Stripe Payment Link in subscription mode).
7. After 2 weeks, ask for a Google review of *your* business and a referral. Offer
   one month free for every referral that signs.

## 7. Upsells (after 5+ clients)
- Google Business Profile optimization: $149 one-time
- Monthly review-request text campaign (they send, you set up): $49/mo
- Extra pages (individual service pages for SEO): $99/page
- Their own trade-specific templates from Stream 2: free, as a goodwill bonus
