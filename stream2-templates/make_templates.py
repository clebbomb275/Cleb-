#!/usr/bin/env python3
"""Generate the sellable spreadsheet products (Excel; also opens in Google Sheets).

    python3 make_templates.py                 # generic "Contractor" versions
    python3 make_templates.py --all-trades     # + one variant per trade in TRADES (for Etsy keyword coverage)

Output: dist/<Trade>/  (one folder per trade, plus a .zip bundle per trade)
"""
import sys
import zipfile
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parent / "dist"

TRADES = {
    "Contractor": ["Labor", "Materials", "Equipment rental", "Permit", "Disposal / dump fee", "Subcontractor"],
    "Roofing": ["Tear-off (per square)", "Shingles (per square)", "Underlayment", "Flashing & vents", "Dumpster", "Labor"],
    "Plumbing": ["Service call", "Labor (per hour)", "Fixtures", "Pipe & fittings", "Water heater", "Permit"],
    "Landscaping": ["Mowing", "Mulch (per yard)", "Plants", "Sod (per sq ft)", "Labor (per hour)", "Haul-away"],
    "Pressure Washing": ["House wash (per sq ft)", "Driveway (per sq ft)", "Deck / fence", "Roof soft wash", "Gutter brightening", "Chemicals"],
    "Cleaning": ["Standard clean", "Deep clean", "Move-out clean", "Inside fridge / oven", "Windows", "Supplies"],
    "HVAC": ["Diagnostic", "Labor (per hour)", "Parts", "Refrigerant (per lb)", "New unit", "Maintenance plan"],
    "Electrical": ["Service call", "Labor (per hour)", "Wire & materials", "Panel upgrade", "Fixtures / outlets", "Permit"],
    "Painting": ["Interior walls (per sq ft)", "Exterior (per sq ft)", "Trim & doors", "Paint & primer", "Prep / repairs", "Labor"],
    "Handyman": ["Labor (per hour)", "Materials", "TV mounting", "Drywall repair", "Furniture assembly", "Trip charge"],
    "Auto Detailing": ["Interior detail", "Exterior wash & wax", "Ceramic coating", "Paint correction", "Headlight restore", "Mobile fee"],
}

NAVY = "1F2A44"
ACCENT = "2F80ED"
SOFT = "F2F5F9"
thin = Side(style="thin", color="D5DBE3")
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
H1 = Font(bold=True, size=18, color=NAVY)
HDR_FONT = Font(bold=True, color="FFFFFF")
HDR_FILL = PatternFill("solid", fgColor=NAVY)
INPUT_FILL = PatternFill("solid", fgColor="FFF8E1")  # yellow = "type here"
SOFT_FILL = PatternFill("solid", fgColor=SOFT)
MONEY = '"$"#,##0.00'
PCT = "0.0%"


def header_row(ws, row, labels, widths=None):
    for i, label in enumerate(labels, 1):
        c = ws.cell(row=row, column=i, value=label)
        c.font, c.fill, c.border = HDR_FONT, HDR_FILL, BOX
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    if widths:
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[chr(64 + i)].width = w


def how_to_sheet(wb, title, steps):
    ws = wb.create_sheet("How to use", 0)
    ws.column_dimensions["A"].width = 100
    ws["A1"] = title
    ws["A1"].font = H1
    ws["A3"] = "Yellow cells are for you to type in. Everything else calculates automatically."
    ws["A3"].fill = INPUT_FILL
    for i, s in enumerate(steps, 5):
        ws.cell(row=i, column=1, value=f"{i - 4}. {s}").alignment = Alignment(wrap_text=True)
    n = 5 + len(steps) + 1
    ws.cell(row=n, column=1, value="Google Sheets: File → Import → Upload this .xlsx → 'Replace spreadsheet'. All formulas work.")
    ws.cell(row=n + 1, column=1, value="Tip: File → Save a copy before your first job, so you always have a blank master.")
    return ws


# ---------------------------------------------------------------- Product 1
def estimate_invoice(trade, items):
    wb = Workbook()
    wb.remove(wb.active)
    how_to_sheet(wb, f"{trade} Estimate & Invoice Kit", [
        "Go to 'Settings' and enter your business name, phone, email, tax rate and default markup once.",
        "Open 'Estimate'. Fill in the customer, then list each line item with quantity and your cost per unit.",
        "Markup is applied automatically to give the customer price. Tax, deposit and total update live.",
        "Print or File → Download → PDF and send it to the customer.",
        "When the job is done, open 'Invoice'. It copies the estimate. Adjust actual quantities, enter payments received.",
        "Balance due updates automatically. Print to PDF and send.",
    ])

    s = wb.create_sheet("Settings")
    s.column_dimensions["A"].width = 28
    s.column_dimensions["B"].width = 40
    settings = [("Business name", f"Your {trade} Company"), ("Phone", "(000) 000-0000"), ("Email", "you@email.com"),
                ("Address / city", "City, ST"), ("License #", ""), ("Sales tax rate", 0.0),
                ("Default markup", 0.25), ("Deposit required", 0.3), ("Payment terms", "Due on completion"),
                ("Estimate valid for (days)", 30)]
    s["A1"] = "Your business settings"
    s["A1"].font = H1
    for i, (k, v) in enumerate(settings, 3):
        s.cell(row=i, column=1, value=k).font = Font(bold=True)
        c = s.cell(row=i, column=2, value=v)
        c.fill, c.border = INPUT_FILL, BOX
        if k in ("Sales tax rate", "Default markup", "Deposit required"):
            c.number_format = PCT

    for kind in ("Estimate", "Invoice"):
        ws = wb.create_sheet(kind)
        for col, w in zip("ABCDEF", (38, 10, 14, 11, 15, 16)):
            ws.column_dimensions[col].width = w
        ws["A1"] = "=Settings!B3"
        ws["A1"].font = H1
        ws["A2"] = '=Settings!B4&"  ·  "&Settings!B5&"  ·  "&Settings!B6'
        ws["A3"] = '=IF(Settings!B7="","","License # "&Settings!B7)'
        ws["E1"] = kind.upper()
        ws["E1"].font = Font(bold=True, size=20, color=ACCENT)
        ws["E2"], ws["E3"] = f"{kind} #", "Date"
        ws["F2"] = "1001" if kind == "Estimate" else "=Estimate!F2"
        ws["F3"] = "=TODAY()"
        ws["F3"].number_format = "mm/dd/yyyy"
        for r in (2, 3):
            ws[f"F{r}"].fill = INPUT_FILL

        ws["A5"] = "BILL TO"
        ws["A5"].font = Font(bold=True, color=ACCENT)
        for r, label in zip(range(6, 10), ("Customer name", "Address", "Phone", "Email")):
            ws[f"A{r}"] = f"=Estimate!A{r}" if kind == "Invoice" else label
            ws[f"A{r}"].fill = INPUT_FILL
        ws["D5"] = "JOB"
        ws["D5"].font = Font(bold=True, color=ACCENT)
        ws["D6"] = "=Estimate!D6" if kind == "Invoice" else "Job description"
        ws["D6"].fill = INPUT_FILL

        header_row(ws, 11, ["Description", "Qty", "Your cost / unit", "Markup", "Price / unit", "Line total"])
        first, last = 12, 31
        for r in range(first, last + 1):
            idx = r - first
            if kind == "Estimate":
                ws[f"A{r}"] = items[idx] if idx < len(items) else None
                ws[f"B{r}"] = 1 if idx < len(items) else None
                ws[f"C{r}"] = 0 if idx < len(items) else None
                ws[f"D{r}"] = "=Settings!$B$9" if idx < len(items) else None
            else:
                for col in "ABCD":
                    ws[f"{col}{r}"] = f'=IF(Estimate!{col}{r}="","",Estimate!{col}{r})'
            ws[f"E{r}"] = f'=IF(C{r}="","",C{r}*(1+N(D{r})))'
            ws[f"F{r}"] = f'=IF(OR(B{r}="",E{r}=""),"",B{r}*E{r})'
            for col in "ABCDEF":
                cell = ws[f"{col}{r}"]
                cell.border = BOX
                if col in "ABCD":
                    cell.fill = INPUT_FILL
            ws[f"C{r}"].number_format = ws[f"E{r}"].number_format = ws[f"F{r}"].number_format = MONEY
            ws[f"D{r}"].number_format = PCT

        t = last + 2
        rows = [("Subtotal", f"=SUM(F{first}:F{last})"),
                ("Tax", f"=F{t}*Settings!B8"),
                ("TOTAL", f"=F{t}+F{t + 1}")]
        if kind == "Estimate":
            rows.append(("Deposit to start", f"=F{t + 2}*Settings!B10"))
        else:
            rows += [("Payments received", 0), ("BALANCE DUE", f"=F{t + 2}-F{t + 3}")]
        for i, (label, f) in enumerate(rows):
            ws[f"E{t + i}"] = label
            ws[f"E{t + i}"].font = Font(bold=True)
            ws[f"F{t + i}"] = f
            ws[f"F{t + i}"].number_format = MONEY
            ws[f"F{t + i}"].border = BOX
            if label in ("TOTAL", "BALANCE DUE"):
                ws[f"F{t + i}"].font = Font(bold=True, size=13, color=ACCENT)
            if label == "Payments received":
                ws[f"F{t + i}"].fill = INPUT_FILL
        ws[f"A{t}"] = "Notes / terms"
        ws[f"A{t}"].font = Font(bold=True)
        ws[f"A{t + 1}"] = ('="Estimate valid for "&Settings!B12&" days. "&Settings!B11' if kind == "Estimate"
                           else '="Terms: "&Settings!B11&". Thank you for your business!"')
        ws[f"A{t + 4}"] = "Customer signature: ____________________" if kind == "Estimate" else None
        ws.print_area = f"A1:F{t + 5}"
        ws.page_setup.fitToWidth = 1
        ws.sheet_properties.pageSetUpPr.fitToPage = True
        ws.freeze_panes = "A12"
    return wb


# ---------------------------------------------------------------- Product 2
def profit_tracker(trade, items):
    wb = Workbook()
    wb.remove(wb.active)
    how_to_sheet(wb, f"{trade} Job Profit Tracker", [
        "Add one row per job on the 'Jobs' sheet: date, customer, what you charged, and your estimated cost.",
        "When the job is done, fill in actual labor hours, labor rate, materials and other costs.",
        "Profit, margin and 'over/under estimate' calculate automatically. Red = losing money on that job.",
        "The 'Dashboard' shows totals, average margin, best job type and a profit chart by month.",
        "Use 'Markup vs Margin' to price new jobs: type the margin you want, it tells you the markup to charge.",
    ])
    ws = wb.create_sheet("Jobs")
    cols = ["Date", "Customer", "Job type", "Status", "Price charged", "Est. cost", "Labor hrs", "Labor rate",
            "Materials", "Other costs", "Actual cost", "Profit", "Margin", "Over/under est."]
    header_row(ws, 1, cols, [12, 20, 18, 12, 13, 12, 10, 11, 12, 12, 13, 13, 10, 14])
    n = 200
    dv_status = DataValidation(type="list", formula1='"Quoted,Booked,Done,Paid"', allow_blank=True)
    dv_type = DataValidation(type="list", formula1="=Lists!$A$2:$A$20", allow_blank=True)
    ws.add_data_validation(dv_status)
    ws.add_data_validation(dv_type)
    for r in range(2, n + 2):
        ws[f"K{r}"] = f'=IF(E{r}="","",G{r}*H{r}+I{r}+J{r})'
        ws[f"L{r}"] = f'=IF(E{r}="","",E{r}-K{r})'
        ws[f"M{r}"] = f'=IF(OR(E{r}="",E{r}=0),"",L{r}/E{r})'
        ws[f"N{r}"] = f'=IF(OR(F{r}="",K{r}=""),"",K{r}-F{r})'
        ws[f"O{r}"] = f'=IF(ISNUMBER(A{r}),MONTH(A{r}),"")'
        for col in "ABCDEFGHIJ":
            ws[f"{col}{r}"].fill = INPUT_FILL
        for col in "EFHIJKLN":
            ws[f"{col}{r}"].number_format = MONEY
        ws[f"A{r}"].number_format = "mm/dd/yyyy"
        ws[f"M{r}"].number_format = PCT
        dv_status.add(f"D{r}")
        dv_type.add(f"C{r}")
    # example row so the buyer sees it working
    import datetime
    ex = [datetime.date.today(), "Example customer", items[0], "Paid", 1200, 700, 10, 35, 350, 50]
    for col, v in zip("ABCDEFGHIJ", ex):
        ws[f"{col}2"] = v
    red = PatternFill("solid", fgColor="FDE2E1")
    green = PatternFill("solid", fgColor="E3F6E8")
    ws.conditional_formatting.add(f"L2:L{n + 1}", CellIsRule(operator="lessThan", formula=["0"], fill=red))
    ws.conditional_formatting.add(f"L2:L{n + 1}", CellIsRule(operator="greaterThan", formula=["0"], fill=green))
    ws.conditional_formatting.add(f"N2:N{n + 1}", CellIsRule(operator="greaterThan", formula=["0"], fill=red))
    ws.column_dimensions["O"].hidden = True
    ws.freeze_panes = "C2"

    lists = wb.create_sheet("Lists")
    lists["A1"] = "Job types (edit me)"
    lists["A1"].font = Font(bold=True)
    for i, it in enumerate(items, 2):
        lists[f"A{i}"] = it
        lists[f"A{i}"].fill = INPUT_FILL
    lists.column_dimensions["A"].width = 30

    d = wb.create_sheet("Dashboard", 1)
    d.column_dimensions["A"].width = 30
    d.column_dimensions["B"].width = 18
    d["A1"] = f"{trade} business dashboard"
    d["A1"].font = H1
    R = f"Jobs!$E$2:$E${n + 1}"
    kpis = [
        ("Jobs logged", f"=COUNT({R})", "0"),
        ("Total revenue", f"=SUM({R})", MONEY),
        ("Total actual cost", f"=SUM(Jobs!$K$2:$K${n + 1})", MONEY),
        ("Total profit", f"=SUM(Jobs!$L$2:$L${n + 1})", MONEY),
        ("Average margin", "=IF(B4=0,0,B6/B4)", PCT),
        ("Jobs that lost money", f'=COUNTIF(Jobs!$L$2:$L${n + 1},"<0")', "0"),
        ("Avg profit per job", "=IF(B3=0,0,B6/B3)", MONEY),
        ("Unpaid (Done, not Paid)", f'=SUMIF(Jobs!$D$2:$D${n + 1},"Done",{R})', MONEY),
    ]
    for i, (k, f, fmt) in enumerate(kpis, 3):
        d[f"A{i}"] = k
        d[f"A{i}"].font = Font(bold=True)
        d[f"B{i}"] = f
        d[f"B{i}"].number_format = fmt
        d[f"B{i}"].fill, d[f"B{i}"].border = SOFT_FILL, BOX

    d["D2"] = "Profit by job type"
    d["D2"].font = Font(bold=True, size=13, color=NAVY)
    header_row_at(d, 3, 4, ["Job type", "Jobs", "Revenue", "Profit", "Margin"])
    for i in range(len(items)):
        r = 4 + i
        d[f"D{r}"] = f"=Lists!A{i + 2}"
        d[f"E{r}"] = f'=COUNTIF(Jobs!$C$2:$C${n + 1},D{r})'
        d[f"F{r}"] = f'=SUMIF(Jobs!$C$2:$C${n + 1},D{r},{R})'
        d[f"G{r}"] = f'=SUMIF(Jobs!$C$2:$C${n + 1},D{r},Jobs!$L$2:$L${n + 1})'
        d[f"H{r}"] = f"=IF(F{r}=0,0,G{r}/F{r})"
        d[f"F{r}"].number_format = d[f"G{r}"].number_format = MONEY
        d[f"H{r}"].number_format = PCT
    for col, w in zip("DEFGH", (26, 8, 13, 13, 10)):
        d.column_dimensions[col].width = w

    d["A13"] = "Profit by month"
    d["A13"].font = Font(bold=True, size=13, color=NAVY)
    header_row_at(d, 14, 1, ["Month", "Profit"])
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    for i, m in enumerate(months):
        r = 15 + i
        d[f"A{r}"] = m
        d[f"B{r}"] = f"=SUMIF(Jobs!$O$2:$O${n + 1},{i + 1},Jobs!$L$2:$L${n + 1})"
        d[f"B{r}"].number_format = MONEY
    chart = BarChart()
    chart.title, chart.y_axis.title, chart.legend = "Profit by month", "Profit", None
    chart.add_data(Reference(d, min_col=2, min_row=14, max_row=26), titles_from_data=True)
    chart.set_categories(Reference(d, min_col=1, min_row=15, max_row=26))
    chart.height, chart.width = 8, 16
    d.add_chart(chart, "D13")

    mm = wb.create_sheet("Markup vs Margin")
    mm.column_dimensions["A"].width = 34
    mm.column_dimensions["B"].width = 16
    mm["A1"] = "Markup vs margin calculator"
    mm["A1"].font = H1
    rows = [("Your cost", 1000, MONEY), ("Margin you want", 0.3, PCT),
            ("→ Price to charge", "=B3/(1-B4)", MONEY), ("→ Markup that equals", "=B5/B3-1", PCT),
            ("→ Profit", "=B5-B3", MONEY)]
    for i, (k, v, fmt) in enumerate(rows, 3):
        mm[f"A{i}"], mm[f"B{i}"] = k, v
        mm[f"B{i}"].number_format = fmt
        mm[f"B{i}"].border = BOX
        if i < 5:
            mm[f"B{i}"].fill = INPUT_FILL
        else:
            mm[f"B{i}"].font = Font(bold=True, color=ACCENT)
    mm["A9"] = "Why it matters: a 30% MARKUP is only a 23% MARGIN. Price on margin and you keep what you planned."
    return wb


def header_row_at(ws, row, col0, labels):
    for i, label in enumerate(labels):
        c = ws.cell(row=row, column=col0 + i, value=label)
        c.font, c.fill, c.border = HDR_FONT, HDR_FILL, BOX


# ---------------------------------------------------------------- Bundle extra
def client_log(trade):
    wb = Workbook()
    ws = wb.active
    ws.title = "Leads & Clients"
    cols = ["Date in", "Name", "Phone", "Email", "Address", "Source", "Service wanted", "Quote $", "Status",
            "Follow-up date", "Notes"]
    header_row(ws, 1, cols, [12, 20, 15, 24, 26, 14, 22, 11, 12, 14, 40])
    dv = DataValidation(type="list", formula1='"New,Quoted,Won,Lost,Repeat customer"', allow_blank=True)
    src = DataValidation(type="list", formula1='"Google,Referral,Facebook,Website,Yard sign,Repeat,Other"', allow_blank=True)
    ws.add_data_validation(dv)
    ws.add_data_validation(src)
    for r in range(2, 302):
        for col in "ABCDEFGHIJK":
            ws[f"{col}{r}"].fill = INPUT_FILL
        ws[f"H{r}"].number_format = MONEY
        ws[f"A{r}"].number_format = ws[f"J{r}"].number_format = "mm/dd/yyyy"
        dv.add(f"I{r}")
        src.add(f"F{r}")
    ws.conditional_formatting.add("J2:J301", CellIsRule(operator="lessThanOrEqual", formula=["TODAY()"],
                                                        fill=PatternFill("solid", fgColor="FDE2E1")))
    ws.freeze_panes = "C2"
    s = wb.create_sheet("Summary")
    s.column_dimensions["A"].width = 26
    s["A1"] = f"{trade} lead summary"
    s["A1"].font = H1
    stats = [("Total leads", '=COUNTA(\'Leads & Clients\'!B2:B301)', "0"),
             ("Won", '=COUNTIF(\'Leads & Clients\'!I2:I301,"Won")', "0"),
             ("Close rate", "=IF(B3=0,0,B4/B3)", PCT),
             ("Won value", '=SUMIF(\'Leads & Clients\'!I2:I301,"Won",\'Leads & Clients\'!H2:H301)', MONEY),
             ("Follow-ups due today", '=COUNTIFS(\'Leads & Clients\'!J2:J301,"<="&TODAY(),\'Leads & Clients\'!I2:I301,"Quoted")', "0")]
    for i, (k, f, fmt) in enumerate(stats, 3):
        s[f"A{i}"], s[f"B{i}"] = k, f
        s[f"A{i}"].font = Font(bold=True)
        s[f"B{i}"].number_format = fmt
    s["A9"] = "Leads by source"
    s["A9"].font = Font(bold=True, color=NAVY)
    for i, source in enumerate(["Google", "Referral", "Facebook", "Website", "Yard sign", "Repeat", "Other"], 10):
        s[f"A{i}"] = source
        s[f"B{i}"] = f'=COUNTIF(\'Leads & Clients\'!F2:F301,A{i})'
    return wb


def build(trade, items):
    folder = OUT / trade.replace(" ", "-")
    folder.mkdir(parents=True, exist_ok=True)
    files = {
        f"{trade} Estimate & Invoice Kit.xlsx": estimate_invoice(trade, items),
        f"{trade} Job Profit Tracker.xlsx": profit_tracker(trade, items),
        f"{trade} Lead & Client Log.xlsx": client_log(trade),
    }
    for name, wb in files.items():
        wb.save(folder / name)
    with zipfile.ZipFile(folder / f"{trade} Business Bundle.zip", "w", zipfile.ZIP_DEFLATED) as z:
        for name in files:
            z.write(folder / name, name)
        z.writestr("READ ME.txt", f"{trade} Business Bundle\n\nOpen any .xlsx in Excel, Numbers or Google Sheets "
                                  "(File > Import > Upload).\nYellow cells are inputs; everything else calculates.\n"
                                  "Start with the 'How to use' tab in each file.\n\nThank you for your purchase!\n")
    print(f"built {folder}")


if __name__ == "__main__":
    targets = TRADES if "--all-trades" in sys.argv else {"Contractor": TRADES["Contractor"]}
    for t, it in targets.items():
        build(t, it)
