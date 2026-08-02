"""Build the one-page per-model cover purchase list.

Quantities are read straight out of cover-tracker.gs so the PDF and the
Google Sheet can never drift apart. Models are grouped into families
(Redmi number series, Galaxy A series, ...) and ordered numerically inside
each family, so similar models sit together for filtering on a supplier site.
"""

import re
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

OUT = "/home/user/AI-SDR/market-research/Cover-Buy-Quantities-By-Model.pdf"
GS = "/home/user/AI-SDR/market-research/cover-tracker.gs"

INK, INK2, INK3 = colors.HexColor("#131822"), colors.HexColor("#4E5969"), colors.HexColor("#8A94A6")
RULE, HAIR = colors.HexColor("#C9D3E0"), colors.HexColor("#E8EDF4")

# quantity colour scale: buy deep / moderate / minimal
TIERS = [
    (20, colors.HexColor("#DCEFE4"), colors.HexColor("#14624A"), "20 and over"),
    (10, colors.HexColor("#FBF0CE"), colors.HexColor("#7A5A05"), "10 to 19"),
    (0,  colors.HexColor("#F9DFDC"), colors.HexColor("#9B3126"), "under 10"),
]

def tier(qty):
    for floor, bg, fg, _ in TIERS:
        if qty >= floor:
            return bg, fg
    return None, None

# ---------------------------------------------------------------- price bands

PRICE = {}
def band(price, models):
    for m in models:
        PRICE[m] = price

band("10,000", ["Redmi 14C", "Redmi 15C"])
band("8,000", ["Redmi 13C", "Redmi 12", "Redmi 12C", "Redmi A4 5G", "Redmi A5"])
band("13,500", ["Redmi Note 12", "Redmi Note 13", "Redmi Note 14", "Redmi Note 14 SE"])
band("6,000", ["Redmi 9A", "Redmi 9", "Redmi 10"])
band("13,000", ["vivo Y29 5G", "vivo Y39 5G", "vivo Y28 5G"])
band("8,000", ["vivo Y19e", "vivo Y18", "vivo Y18e", "vivo Y20", "vivo Y21",
               "vivo Y33s", "vivo Y16", "vivo Y22"])
band("13,500", ["vivo T4x 5G", "vivo T3x 5G"])
band("17,000", ["Galaxy A16 5G", "Galaxy A17 5G"])
band("14,000", ["Galaxy A14 5G", "Galaxy A15 5G"])
band("13,500", ["Galaxy M16 5G", "Galaxy F16 5G", "Galaxy M14 5G"])
band("10,000", ["Galaxy A06", "Galaxy A07 5G"])
band("8,000", ["Galaxy A12", "Galaxy A13"])
band("11,000", ["realme C71", "realme C75 5G", "Narzo 80 Lite"])
band("10,000", ["realme C53", "realme C55", "realme C65", "Narzo N5x"])
band("10,500", ["OPPO A5x 5G", "OPPO A3x", "OPPO K13x 5G"])
band("9,500", ["OPPO A17", "OPPO A38", "OPPO A58", "OPPO A79"])
band("Various", ["Lava / new launches / odd requests"])
band("7,000", ["itel A90", "Tecno Spark 40", "Infinix Smart 10"])
band("12,000", ["POCO C75", "POCO M6", "POCO M7", "POCO M7 Pro 5G"])
band("12,000", ["Moto G45 5G", "Moto G57", "Moto G85 5G"])
band("18,000", ["iPhone 11", "iPhone 12", "iPhone 13"])
band("35,000", ["iPhone 14", "iPhone 14 Plus"])
band("45,000", ["iPhone 13 Pro", "iPhone 14 Pro"])
band("55,000", ["iPhone 15", "iPhone 16", "iPhone 16e"])
band("82,900", ["iPhone 17"])

# ------------------------------------------------------------------ families

FAMILY_RULES = [
    (r"^Redmi Note", "Redmi Note series"),
    (r"^Redmi A\d",  "Redmi A series"),
    (r"^Redmi \d",   "Redmi number series"),
    (r"^vivo T",     "vivo T series"),
    (r"^vivo Y",     "vivo Y series"),
    (r"^Galaxy A",   "Galaxy A series"),
    (r"^Galaxy M",   "Galaxy M series"),
    (r"^Galaxy F",   "Galaxy F series"),
    (r"^realme C",   "realme C series"),
    (r"^Narzo",      "Narzo series"),
    (r"^OPPO A",     "OPPO A series"),
    (r"^OPPO K",     "OPPO K series"),
    (r"^POCO C",     "POCO C series"),
    (r"^POCO M",     "POCO M series"),
    (r"^Moto G",     "Moto G series"),
    (r"^itel",       "itel"),
    (r"^Tecno",      "Tecno"),
    (r"^Infinix",    "Infinix"),
    (r"^iPhone",     "iPhone"),
    (r"^Lava",       "Walk-in buffer"),
]

SUFFIX_RANK = {"": 0, "A": 1, "C": 2, "e": 3, "s": 4, "x": 5,
               "Plus": 6, "Pro": 7, "SE": 8, "Lite": 9}

def family_of(model):
    for pattern, label in FAMILY_RULES:
        if re.match(pattern, model):
            return label
    raise AssertionError("no family rule for %r" % model)

def sort_key(model):
    """Position inside a family: Redmi 12 < Redmi 12C < Redmi 13C."""
    core = re.sub(r"\s*5G$", "", model)
    m = re.search(r"(\d+)\s*([A-Za-z]*)", core)
    if not m:
        return (0, 0, core)
    num = int(m.group(1))
    suffix = m.group(2)
    tail = core[m.end():].strip()
    rank = SUFFIX_RANK.get(suffix if suffix else tail, 50)
    return (num, rank, core)

# ------------------------------------------------- read quantities from the gs

blk = open(GS).read().split("var DATA = [", 1)[1].split("\n];", 1)[0]
GROUPS, cur = [], None
for line in blk.splitlines():
    mb = re.match(r"\s*\['([^']+)',\s*'(#[0-9A-Fa-f]{6})',\s*'(#[0-9A-Fa-f]{6})'", line)
    if mb:
        cur = {"b": mb.group(1), "a": mb.group(2), "t": mb.group(3), "m": []}
        GROUPS.append(cur)
        continue
    for m, q in re.findall(r"\['([^']+)',\s*(\d+)\]", line):
        cur["m"].append([m, int(q)])

for g in GROUPS:
    fams = {}
    for model, qty in g["m"]:
        fams.setdefault(family_of(model), []).append((model, qty))
    ordered = []
    for label, members in fams.items():
        members.sort(key=lambda x: sort_key(x[0]))
        ordered.append({"label": label, "members": members,
                        "total": sum(q for _, q in members)})
    ordered.sort(key=lambda f: -f["total"])
    g["families"] = ordered
    g["total"] = sum(f["total"] for f in ordered)

TOTAL = sum(g["total"] for g in GROUPS)
NMODELS = sum(len(g["m"]) for g in GROUPS)
NFAM = sum(len(g["families"]) for g in GROUPS)
missing = [m for g in GROUPS for m, _ in g["m"] if m not in PRICE]
assert not missing, "no price band for: %s" % missing
assert TOTAL == 1100, "total is %d, expected 1100" % TOTAL

# ------------------------------------------------------------------- styling

title_st = ParagraphStyle("t", fontName="Helvetica-Bold", fontSize=16, leading=18.5, textColor=INK)
eyebrow_st = ParagraphStyle("e", fontName="Courier-Bold", fontSize=6.6, leading=8.5, textColor=INK3)
sub_st = ParagraphStyle("s", fontName="Helvetica", fontSize=8, leading=11, textColor=INK2)
th_st = ParagraphStyle("th", fontName="Courier-Bold", fontSize=5.6, leading=7.5, textColor=INK3)
th_r = ParagraphStyle("thr", parent=th_st, alignment=2)
brand_st = ParagraphStyle("b", fontName="Helvetica-Bold", fontSize=7.6, leading=9.4, textColor=INK)
btot_st = ParagraphStyle("bt", fontName="Courier-Bold", fontSize=7.4, leading=9.4, textColor=INK, alignment=2)
fam_st = ParagraphStyle("fam", fontName="Courier-Bold", fontSize=5.7, leading=7.4, textColor=INK3)
famq_st = ParagraphStyle("famq", fontName="Courier", fontSize=5.7, leading=7.4, textColor=INK3, alignment=2)
model_st = ParagraphStyle("m", fontName="Helvetica", fontSize=7, leading=8.2, textColor=INK)
price_st = ParagraphStyle("p", fontName="Courier", fontSize=6.6, leading=8.2, textColor=INK2, alignment=2)
qty_st = ParagraphStyle("q", fontName="Courier-Bold", fontSize=7.2, leading=8.2, textColor=INK, alignment=2)
QTY_ST = {fg.hexval(): ParagraphStyle("q" + fg.hexval(), parent=qty_st, textColor=fg)
          for _, _, fg, _ in TIERS}
legend_st = ParagraphStyle("lg", fontName="Courier-Bold", fontSize=5.8, leading=8,
                           textColor=INK2, alignment=1)
foot_st = ParagraphStyle("f", fontName="Helvetica", fontSize=6.4, leading=8.6, textColor=INK3)

COLW = [50 * mm, 18.5 * mm, 15 * mm]
GUTTER = 6 * mm

def build_column(groups):
    rows = [[Paragraph("MODEL", th_st), Paragraph("PRICE Rs", th_r),
             Paragraph("BUY", th_r)]]
    st = [
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (0, -1), 4),
        ("RIGHTPADDING", (-1, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 1.0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1.0),
        ("LINEBELOW", (0, 0), (-1, 0), 0.7, RULE),
    ]
    r = 1
    for g in groups:
        rows.append([Paragraph(g["b"], brand_st), "",
                     Paragraph(str(g["total"]), btot_st)])
        st += [
            ("SPAN", (0, r), (1, r)),
            ("BACKGROUND", (0, r), (-1, r), colors.HexColor(g["t"])),
            ("LINEBEFORE", (0, r), (0, r), 2.2, colors.HexColor(g["a"])),
            ("LINEABOVE", (0, r), (-1, r), 0.6, RULE),
            ("LINEBELOW", (0, r), (-1, r), 0.4, RULE),
            ("TOPPADDING", (0, r), (-1, r), 2.0),
            ("BOTTOMPADDING", (0, r), (-1, r), 2.0),
        ]
        r += 1

        show_family = len(g["families"]) > 1
        for fi, fam in enumerate(g["families"]):
            if show_family:
                rows.append([Paragraph(fam["label"].upper(), fam_st), "",
                             Paragraph(str(fam["total"]), famq_st)])
                st += [
                    ("SPAN", (0, r), (1, r)),
                    ("TOPPADDING", (0, r), (-1, r), 2.2),
                    ("BOTTOMPADDING", (0, r), (-1, r), 0.6),
                    ("LEFTPADDING", (0, r), (0, r), 6),
                ]
                if fi:
                    st.append(("LINEABOVE", (0, r), (-1, r), 0.3, HAIR))
                r += 1
            for i, (model, qty) in enumerate(fam["members"]):
                bg, fg = tier(qty)
                rows.append([Paragraph(model, model_st),
                             Paragraph(PRICE[model], price_st),
                             Paragraph(str(qty), QTY_ST[fg.hexval()])])
                st.append(("BACKGROUND", (2, r), (2, r), bg))
                st.append(("LEFTPADDING", (0, r), (0, r), 10 if show_family else 6))
                if i < len(fam["members"]) - 1:
                    st.append(("LINEBELOW", (0, r), (-1, r), 0.3, HAIR))
                r += 1
    st.append(("LINEBELOW", (0, r - 1), (-1, r - 1), 0.7, RULE))
    t = Table(rows, colWidths=COLW)
    t.setStyle(TableStyle(st))
    return t

counts = []
for g in GROUPS:
    n = 1 + len(g["m"])
    if len(g["families"]) > 1:
        n += len(g["families"])
    counts.append(n)

best, split = None, 1
for k in range(1, len(GROUPS)):
    diff = abs(sum(counts[:k]) - sum(counts[k:]))
    if best is None or diff < best:
        best, split = diff, k

outer = Table([[build_column(GROUPS[:split]), "", build_column(GROUPS[split:])]],
              colWidths=[sum(COLW), GUTTER, sum(COLW)])
outer.setStyle(TableStyle([
    ("VALIGN", (0, 0), (-1, -1), "TOP"),
    ("LEFTPADDING", (0, 0), (-1, -1), 0),
    ("RIGHTPADDING", (0, 0), (-1, -1), 0),
    ("TOPPADDING", (0, 0), (-1, -1), 0),
    ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
]))

legend_cells = [Paragraph("BUY " + label.upper(), legend_st) for _, _, _, label in TIERS]
legend = Table([legend_cells], colWidths=[30 * mm] * 3, hAlign="LEFT")
legend.setStyle(TableStyle(
    [("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
     ("TOPPADDING", (0, 0), (-1, -1), 2.5),
     ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5)] +
    [("BACKGROUND", (i, 0), (i, 0), bg) for i, (_, bg, _, _) in enumerate(TIERS)] +
    [("TEXTCOLOR", (i, 0), (i, 0), fg) for i, (_, _, fg, _) in enumerate(TIERS)]))

W = sum(COLW) * 2 + GUTTER
hr = Table([[""]], colWidths=[W], rowHeights=[1.6])
hr.setStyle(TableStyle([
    ("BACKGROUND", (0, 0), (-1, -1), INK),
    ("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
    ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
]))

doc = SimpleDocTemplate(OUT, pagesize=A4,
                        leftMargin=(210 * mm - W) / 2, rightMargin=(210 * mm - W) / 2,
                        topMargin=12 * mm, bottomMargin=10 * mm,
                        title="Cover Buy Quantities by Model")

story = [
    Paragraph("COVER PURCHASE LIST &nbsp;&middot;&nbsp; SEONI &amp; JABALPUR, MP "
              "&nbsp;&middot;&nbsp; AUGUST 2026", eyebrow_st),
    Spacer(1, 2.5),
    Paragraph("How many cover pieces to buy, model by model", title_st),
    Spacer(1, 4),
    hr,
    Spacer(1, 4),
    Paragraph("%d phone models across %d brands, totalling <b>%d cover pieces</b> for the "
              "initial inventory. Models are grouped into series and run in number order inside "
              "each series, so related models stay together while you filter on the supplier site."
              % (NMODELS, len(GROUPS), TOTAL), sub_st),
    Spacer(1, 4),
    legend,
    Spacer(1, 5),
    outer,
    Spacer(1, 5),
    Paragraph("Quantities are allocated from local sales share, then split across the individual "
              "models inside each price band. Covers sell to the installed base as well as to new "
              "handset sales, so older models keep a meaningful allocation here even where the "
              "handset buy list recommends tapering them. Treat each figure as a ceiling for the "
              "first order, not a commitment.", foot_st),
]

doc.build(story)
print("written:", OUT)
print("models: %d  families: %d  total: %d  split: %d/%d brands"
      % (NMODELS, NFAM, TOTAL, split, len(GROUPS) - split))
