#!/usr/bin/env python3
"""One command to rebuild everything after editing brand.json or a client JSON.

    python3 build_all.py            # site + demo sites (+ templates if openpyxl is installed)

Outputs:
    site/                       -> deploy this folder (Cloudflare Pages / GitHub Pages)
    stream2-templates/dist/     -> upload these to Gumroad / Etsy (not deployed)
"""
import datetime
import html
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC, OUT = ROOT / "site_src", ROOT / "site"
brand = json.loads((ROOT / "brand.json").read_text())

PAGES = {
    "index.html": ("{name}: Websites for local service businesses, live in 48 hours",
                   "Fast, mobile-first websites for roofers, plumbers, landscapers and local trades. "
                   "Click-to-call, quote forms, local SEO. ${price_setup} flat."),
    "templates.html": ("Contractor Estimate, Invoice & Job Profit Templates (Excel + Google Sheets) | {name}",
                       "Spreadsheet templates for trades: estimate & invoice kit, job profit tracker and lead log. "
                       "Instant download, no subscription."),
    "tools/review-qr.html": ("Free Google Review QR Code Generator for Small Businesses | {name}",
                             "Make a free QR code that opens your Google review form. Print review cards for "
                             "receipts and trucks. No sign-up."),
    "tools/markup-calculator.html": ("Markup vs Margin Calculator for Contractors (Free) | {name}",
                                     "Free contractor markup vs margin calculator. Enter your job cost and target "
                                     "margin to see exactly what to charge."),
}


def fill(text, extra):
    vals = {**{k: str(v) for k, v in brand.items()}, **extra}
    for k, v in vals.items():
        text = text.replace("{{" + k + "}}", v)
    return text


def demo_cards():
    cards = []
    for f in sorted((ROOT / "stream1-websites" / "clients").glob("*.json")):
        c = json.loads(f.read_text())
        if not c.get("sample"):
            continue  # only fictional samples go in the public gallery
        slug = c.get("slug") or f.stem
        cards.append(
            f'<a class="card demo" href="demos/{slug}/"><div class="thumb" style="background:linear-gradient(135deg,'
            f'{c.get("color", "#2f80ed")},#111)">{html.escape(c["business_name"])}</div>'
            f'<h3>{html.escape(c["trade"])}</h3><p>{html.escape(c["city"])}, {html.escape(c["state"])} · sample site</p></a>')
    return "".join(cards)


def main():
    # 1) client demo sites -> site/demos/
    clients = sorted(str(p) for p in (ROOT / "stream1-websites" / "clients").glob("*.json"))
    subprocess.run([sys.executable, str(ROOT / "stream1-websites" / "build.py"), *clients], check=True)

    # 2) hub site pages
    layout = (SRC / "_layout.html").read_text()
    form_action = f"https://formspree.io/f/{brand['formspree_id']}" if brand.get("formspree_id") else f"mailto:{brand['email']}"
    for rel, (title, desc) in PAGES.items():
        depth = rel.count("/")
        extra = {
            "root": "../" * depth,
            "page_path": "/" + ("" if rel == "index.html" else rel),
            "page_title": html.escape(title.format(**brand)),
            "page_description": html.escape(desc.replace("${price_setup}", f"${brand['price_setup']}")),
            "year": str(datetime.date.today().year),
            "form_action": form_action,
            "demo_cards": demo_cards(),
        }
        content = fill((SRC / rel).read_text(), extra)
        page = fill(layout.replace("{{content}}", content), extra)
        dest = OUT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(page)
        print("built", dest.relative_to(ROOT))

    # 3) static assets
    shutil.copytree(SRC / "assets", OUT / "assets", dirs_exist_ok=True)
    (OUT / "robots.txt").write_text(f"User-agent: *\nDisallow: /demos/\nSitemap: {brand['site_url']}/sitemap.xml\n")
    urls = "".join(f"<url><loc>{brand['site_url']}/{'' if p == 'index.html' else p}</loc></url>" for p in PAGES)
    (OUT / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')

    # 4) sellable templates (optional dependency)
    try:
        import openpyxl  # noqa: F401
        subprocess.run([sys.executable, str(ROOT / "stream2-templates" / "make_templates.py"), "--all-trades"], check=True)
    except ImportError:
        print("skip templates: pip install openpyxl")


if __name__ == "__main__":
    main()
