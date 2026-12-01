#!/usr/bin/env python3
"""Build a client website from a JSON file.

Usage:
    python3 build.py clients/acme-roofing.json            # -> ../site/demos/acme-roofing/index.html
    python3 build.py clients/*.json                        # build all
    python3 build.py clients/acme.json --out /some/dir     # custom output folder
    python3 build.py --new "Joe's Plumbing"                # scaffold a new client JSON

Demo sites (\"demo\": true) get a noindex tag and a small preview banner, so a
business you haven't signed yet never shows up in Google under your demo URL.
"""
import datetime
import html
import json
import re
import sys
from pathlib import Path
from string import Template

HERE = Path(__file__).resolve().parent
TEMPLATE = Template((HERE / "templates" / "site.html").read_text())
DEFAULT_OUT = HERE.parent / "site" / "demos"

REQUIRED = ["business_name", "trade", "city", "state", "phone", "services"]


def esc(s):
    return html.escape(str(s), quote=True)


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def render(c, brand=None):
    missing = [k for k in REQUIRED if not c.get(k)]
    if missing:
        raise SystemExit(f"{c.get('business_name', '?')}: missing fields {missing}")

    phone_digits = "+1" + re.sub(r"\D", "", c["phone"])[-10:]
    services = c["services"]
    reviews = c.get("reviews", [])
    areas = c.get("service_areas", [c["city"]])

    services_html = "".join(
        f'<div class="card"><h3>{esc(s["name"])}</h3><p>{esc(s.get("desc", ""))}</p></div>'
        for s in services
    )
    reviews_html = "".join(
        f'<div class="card"><div class="stars">★★★★★</div><p>“{esc(r["text"])}”</p>'
        f'<div class="who">{esc(r["name"])}{" · " + esc(r["source"]) if r.get("source") else ""}</div></div>'
        for r in reviews
    )
    badges = c.get("badges", ["Free estimates", "Licensed & insured", "Locally owned"])

    name = c["business_name"]
    words = name.split()
    logo_html = esc(name) if len(words) < 2 else f"{esc(' '.join(words[:-1]))} <span>{esc(words[-1])}</span>"

    schema = {
        "@context": "https://schema.org",
        "@type": c.get("schema_type", "HomeAndConstructionBusiness"),
        "name": name,
        "telephone": phone_digits,
        "areaServed": areas,
        "address": {"@type": "PostalAddress", "addressLocality": c["city"], "addressRegion": c["state"]},
    }
    if c.get("url"):
        schema["url"] = c["url"]

    form_action = c.get("form_action") or (
        f"https://formspree.io/f/{brand['formspree_id']}" if brand and brand.get("formspree_id") else "#"
    )

    page = TEMPLATE.substitute(
        business_name=esc(name),
        trade=esc(c["trade"]),
        trade_lower=esc(c["trade"].lower()),
        city=esc(c["city"]),
        state=esc(c["state"]),
        phone=esc(c["phone"]),
        phone_digits=phone_digits,
        tagline=esc(c.get("tagline", f"Trusted {c['trade'].lower()} serving {c['city']} and surrounding areas.")),
        headline=esc(c.get("headline", f"{c['city']}'s go-to {c['trade'].lower()} pros")),
        color=c.get("color", "#1f6feb"),
        logo_html=logo_html,
        badges_html="".join(f"<span>✓ {esc(b)}</span>" for b in badges),
        services_html=services_html,
        reviews_html=reviews_html,
        review_summary=esc(c.get("review_summary", "Real reviews from real neighbors.")),
        about=esc(c.get("about", f"{name} is a locally owned {c['trade'].lower()} company serving {c['city']}. "
                                 "We show up on time, quote honestly and stand behind our work.")),
        areas_html="".join(f"<span>{esc(a)}</span>" for a in areas),
        hours=esc(c.get("hours", "Mon–Sat 7am–6pm")),
        service_options="".join(f"<option>{esc(s['name'])}</option>" for s in services) + "<option>Other</option>",
        form_action=esc(form_action),
        year=datetime.date.today().year,
        license_html=f" · License #{esc(c['license'])}" if c.get("license") else "",
        robots='<meta name="robots" content="noindex,nofollow">' if c.get("demo", True) else "",
        schema_json=json.dumps(schema).replace("</", "<\\/"),
    )

    if not reviews:  # never invent reviews: hide the section until real ones are pasted in
        page = re.sub(r'<section class="reviews".*?</section>\n', "", page, flags=re.S)

    if c.get("demo", True):
        banner = ('<div style="background:#111;color:#fff;text-align:center;padding:8px;font:600 14px Inter,sans-serif">'
                  + ("Sample site · fictional business" if c.get("sample") else f"Preview built for {esc(name)} · not live yet")
                  + "</div>")
        page = page.replace("<body>", "<body>\n" + banner, 1)
    return page


def scaffold(name):
    slug = slugify(name)
    path = HERE / "clients" / f"{slug}.json"
    example = json.loads((HERE / "clients" / "summit-ridge-roofing.json").read_text())
    example.update({"business_name": name, "reviews": [], "demo": True})
    path.write_text(json.dumps(example, indent=2, ensure_ascii=False))
    print(f"Created {path.relative_to(HERE)}. Edit it, then: python3 build.py {path.relative_to(HERE)}")


def main(argv):
    if not argv:
        print(__doc__)
        return
    if argv[0] == "--new":
        scaffold(" ".join(argv[1:]))
        return
    out = DEFAULT_OUT
    if "--out" in argv:
        i = argv.index("--out")
        out = Path(argv[i + 1])
        argv = argv[:i] + argv[i + 2:]
    brand_path = HERE.parent / "brand.json"
    brand = json.loads(brand_path.read_text()) if brand_path.exists() else None
    for f in argv:
        c = json.loads(Path(f).read_text())
        slug = c.get("slug") or slugify(c["business_name"])
        dest = out / slug
        dest.mkdir(parents=True, exist_ok=True)
        (dest / "index.html").write_text(render(c, brand))
        print(f"built {dest / 'index.html'}")


if __name__ == "__main__":
    main(sys.argv[1:])
