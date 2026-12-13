"""Professional Agricultural Market Register PDF generation for Seller and Buyer reports."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

BACKEND_DIR = Path(__file__).resolve().parent
REPORTS_ROOT = BACKEND_DIR / "reports"
SELLER_REPORTS_DIR = REPORTS_ROOT / "seller-reports"
BUYER_REPORTS_DIR = REPORTS_ROOT / "buyer-reports"

DARK_GREEN = colors.HexColor("#14532d")
BORDER_GREEN = colors.HexColor("#166534")
LIGHT_GREEN_BG = colors.HexColor("#dcfce7")
ALT_ROW_BG = colors.HexColor("#f7fcf8")
SUMMARY_BG = colors.HexColor("#f0fdf4")
TEXT_DARK = colors.HexColor("#0f172a")
MUTED_TEXT = colors.HexColor("#334155")

MIN_REGISTER_ROWS = 15


def ensure_report_dirs() -> None:
    """Create seller-reports and buyer-reports directories if they do not exist."""
    SELLER_REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    BUYER_REPORTS_DIR.mkdir(parents=True, exist_ok=True)


def _num(value: Any) -> Optional[float]:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _fmt_rs(value: Optional[float]) -> str:
    if value is None:
        return "N/A"
    return f"{value:,.2f}"


def _fmt_qty(value: Optional[float]) -> str:
    if value is None:
        return "N/A"
    return f"{value:g} qtl"


def _fmt_date(value: Any) -> str:
    if not value:
        return "N/A"
    raw = str(value).strip()
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return dt.strftime("%Y-%m-%d")
    except ValueError:
        return raw[:10]


class _NumberedCanvas(canvas.Canvas):
    """Canvas that renders 'Page X of Y' and generation timestamp in the footer."""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        self._saved_page_states: List[Dict[str, Any]] = []

    def showPage(self) -> None:
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self) -> None:
        total_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self._draw_footer(total_pages)
            super().showPage()
        super().save()

    def _draw_footer(self, total_pages: int) -> None:
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(MUTED_TEXT)
        page_w = self._pagesize[0]
        self.drawString(12 * mm, 7 * mm, "AGRI NEXUS — Agricultural Market Transaction Register")
        self.drawRightString(page_w - 12 * mm, 7 * mm, f"Page {self._pageNumber} of {total_pages}")
        self.restoreState()


def _register_styles() -> Dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "RegTitle",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=18,
            textColor=DARK_GREEN,
            alignment=1,  # center
            spaceAfter=2,
        ),
        "subtitle": ParagraphStyle(
            "RegSub",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=11,
            textColor=MUTED_TEXT,
            alignment=1,
            spaceAfter=6,
        ),
        "meta": ParagraphStyle(
            "RegMeta",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=11,
            textColor=TEXT_DARK,
        ),
        "th": ParagraphStyle(
            "RegTH",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=7.5,
            leading=9.5,
            textColor=DARK_GREEN,
            alignment=1,
        ),
        "td": ParagraphStyle(
            "RegTD",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7.5,
            leading=9.5,
            textColor=TEXT_DARK,
        ),
        "td_num": ParagraphStyle(
            "RegTDNum",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7.5,
            leading=9.5,
            textColor=TEXT_DARK,
            alignment=2,
        ),
        "td_center": ParagraphStyle(
            "RegTDCenter",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=7.5,
            leading=9.5,
            textColor=TEXT_DARK,
            alignment=1,
        ),
        "summary_title": ParagraphStyle(
            "SumTitle",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            leading=12,
            textColor=DARK_GREEN,
        ),
        "summary_item": ParagraphStyle(
            "SumItem",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.5,
            leading=12,
            textColor=TEXT_DARK,
        ),
        "notice": ParagraphStyle(
            "Notice",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=8.5,
            leading=11,
            textColor=MUTED_TEXT,
        ),
    }


def _build_register_table(
    headers: Sequence[str],
    rows: List[List[str]],
    col_widths: Sequence[float],
    numeric_cols: set[int],
    center_cols: set[int],
    styles: Dict[str, ParagraphStyle],
) -> Table:
    """Build a register table with at least 15 rows and repeating headers across pages."""
    padded_rows = list(rows)
    while len(padded_rows) < MIN_REGISTER_ROWS:
        idx = len(padded_rows) + 1
        blank_row = ["" for _ in headers]
        blank_row[0] = str(idx)
        padded_rows.append(blank_row)

    table_data = [[Paragraph(h, styles["th"]) for h in headers]]
    for row in padded_rows:
        cells = []
        for col_idx, val in enumerate(row):
            if col_idx in numeric_cols:
                st = styles["td_num"]
            elif col_idx in center_cols:
                st = styles["td_center"]
            else:
                st = styles["td"]
            cells.append(Paragraph(str(val), st))
        table_data.append(cells)

    table = Table(table_data, colWidths=list(col_widths), repeatRows=1)
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), LIGHT_GREEN_BG),
            ("TEXTCOLOR", (0, 0), (-1, 0), DARK_GREEN),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ALT_ROW_BG]),
            ("GRID", (0, 0), (-1, -1), 0.6, BORDER_GREEN),
            ("BOX", (0, 0), (-1, -1), 1.0, DARK_GREEN),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ])
    )
    return table


def _build_signature_block(left_label: str, right_label: str, total_width: float, styles: Dict[str, ParagraphStyle]) -> Table:
    sig_table = Table(
        [
            [
                Paragraph(f"<br/><br/>______________________________<br/><b>{left_label}</b>", styles["td_center"]),
                Paragraph(f"<br/><br/>______________________________<br/><b>{right_label}</b>", styles["td_center"]),
            ]
        ],
        colWidths=[total_width / 2.0, total_width / 2.0],
    )
    sig_table.setStyle(
        TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "BOTTOM"),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
        ])
    )
    return sig_table


def generate_seller_report_pdf(records: List[Dict[str, Any]]) -> Path:
    """Generate MARKET CROP SALES & PAYMENT REGISTER PDF in backend/reports/seller-reports/."""
    ensure_report_dirs()
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    output_path = SELLER_REPORTS_DIR / f"seller_register_{stamp}_{uuid.uuid4().hex[:6]}.pdf"

    styles = _register_styles()
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=landscape(A4),
        leftMargin=11 * mm,
        rightMargin=11 * mm,
        topMargin=11 * mm,
        bottomMargin=14 * mm,
        title="MARKET CROP SALES & PAYMENT REGISTER",
    )

    first = records[0] if records else {}
    unique_sellers = {str(r.get("seller_name") or "").strip() for r in records if r.get("seller_name")}
    unique_markets = {str(r.get("location") or "").strip() for r in records if r.get("location")}

    header_seller = first.get("seller_name", "N/A") if len(unique_sellers) == 1 else (f"All Sellers ({len(unique_sellers)})" if unique_sellers else "N/A")
    header_market = first.get("location", "N/A") if len(unique_markets) == 1 else (f"Multiple Mandis ({len(unique_markets)})" if unique_markets else "N/A")
    header_mobile = first.get("contact_details", "N/A") if len(unique_sellers) == 1 else "See Register Rows"
    header_id = first.get("id", "N/A") if len(records) == 1 else f"{len(records)} Records"

    # Landscape A4 usable width = 297 - 22 = 275 mm
    total_w = 275 * mm
    meta_table = Table(
        [
            [
                Paragraph(f"<b>Farmer / Seller Name:</b> {header_seller}", styles["meta"]),
                Paragraph(f"<b>Date:</b> {generated_at}", styles["meta"]),
                Paragraph(f"<b>Market / Mandi Name:</b> {header_market}", styles["meta"]),
            ],
            [
                Paragraph(f"<b>Mobile Number:</b> {header_mobile}", styles["meta"]),
                Paragraph(f"<b>Seller ID:</b> {header_id}", styles["meta"]),
                Paragraph(f"<b>Total Seller Records:</b> {len(records)}", styles["meta"]),
            ],
        ],
        colWidths=[total_w * 0.36, total_w * 0.32, total_w * 0.32],
    )
    meta_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), SUMMARY_BG),
            ("BOX", (0, 0), (-1, -1), 0.75, BORDER_GREEN),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER_GREEN),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ])
    )

    headers = [
        "S.No.",
        "Date",
        "Crop Name",
        "Qty / Bags",
        "Net Weight (Qtl)",
        "Rate / Unit (₹)",
        "Gross Amount (₹)",
        "Mandi / Hamali Charges (₹)",
        "Net Amount Paid (₹)",
        "Payment Mode",
        "Buyer / Agent Name & Signature",
    ]
    col_widths = [
        11 * mm, 21 * mm, 24 * mm, 20 * mm, 23 * mm,
        24 * mm, 27 * mm, 27 * mm, 27 * mm, 24 * mm, 47 * mm,
    ]

    total_gross = 0.0
    total_deductions = 0.0
    total_cash = 0.0
    total_online = 0.0
    total_pending = 0.0

    rows: List[List[str]] = []
    for idx, rec in enumerate(records, start=1):
        weight = _num(rec.get("available_quantity_quintals"))
        rate = _num(rec.get("price_per_quintal"))
        mandi_chg = _num(rec.get("mandi_charges")) or 0.0
        other_ded = _num(rec.get("other_deductions")) or 0.0
        deductions = mandi_chg + other_ded

        gross = (weight * rate) if (weight is not None and rate is not None) else None
        net_payable = (gross - deductions) if gross is not None else None
        paid_val = _num(rec.get("amount_paid"))
        if paid_val is None and net_payable is not None:
            paid_val = net_payable if str(rec.get("order_status") or "").upper() == "SOLD" else 0.0

        mode = str(rec.get("payment_mode") or "").strip() or "N/A"
        mode_upper = mode.upper()

        if gross is not None:
            total_gross += gross
            total_deductions += deductions
        if paid_val is not None:
            if mode_upper == "CASH":
                total_cash += paid_val
            elif mode_upper in {"UPI", "BANK", "ONLINE"}:
                total_online += paid_val
        if net_payable is not None and paid_val is not None:
            total_pending += max(0.0, net_payable - paid_val)

        seller_label = str(rec.get("seller_name") or "N/A")
        contact_label = str(rec.get("contact_details") or "")
        agent_label = str(rec.get("buyer_agent_name") or "").strip()
        agent_cell = f"{agent_label} ({seller_label})" if agent_label else f"{seller_label} | {contact_label}"

        rows.append([
            str(idx),
            _fmt_date(rec.get("listing_date")),
            str(rec.get("commodity") or "N/A"),
            str(rec.get("quantity_bags") or "N/A"),
            _fmt_qty(weight),
            _fmt_rs(rate),
            _fmt_rs(gross),
            _fmt_rs(deductions) if gross is not None else "N/A",
            _fmt_rs(paid_val if paid_val is not None else net_payable),
            mode,
            agent_cell,
        ])

    register_table = _build_register_table(
        headers=headers,
        rows=rows,
        col_widths=col_widths,
        numeric_cols={4, 5, 6, 7, 8},
        center_cols={0, 1, 9},
        styles=styles,
    )

    summary_table = Table(
        [
            [
                Paragraph("SUMMARY &amp; BALANCE CHECK", styles["summary_title"]),
                "",
                "",
            ],
            [
                Paragraph(f"<b>Total Gross Sales (₹):</b> ₹{_fmt_rs(total_gross)}", styles["summary_item"]),
                Paragraph(f"<b>Total Deductions (₹):</b> ₹{_fmt_rs(total_deductions)}", styles["summary_item"]),
                Paragraph(f"<b>Pending Balance (₹):</b> ₹{_fmt_rs(total_pending)}", styles["summary_item"]),
            ],
            [
                Paragraph(f"<b>Total Cash Received (₹):</b> ₹{_fmt_rs(total_cash)}", styles["summary_item"]),
                Paragraph(f"<b>Total Online / Bank Received (₹):</b> ₹{_fmt_rs(total_online)}", styles["summary_item"]),
                Paragraph(f"<b>Records Included:</b> {len(records)}", styles["summary_item"]),
            ],
        ],
        colWidths=[total_w / 3.0, total_w / 3.0, total_w / 3.0],
    )
    summary_table.setStyle(
        TableStyle([
            ("SPAN", (0, 0), (-1, 0)),
            ("BACKGROUND", (0, 0), (-1, 0), LIGHT_GREEN_BG),
            ("BACKGROUND", (0, 1), (-1, -1), SUMMARY_BG),
            ("BOX", (0, 0), (-1, -1), 0.9, DARK_GREEN),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER_GREEN),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ])
    )

    story: List[Any] = [
        Paragraph("MARKET CROP SALES &amp; PAYMENT REGISTER", styles["title"]),
        Paragraph("AGRI NEXUS &mdash; Official Seller Transaction &amp; Payment Ledger", styles["subtitle"]),
        meta_table,
        Spacer(1, 6),
    ]
    if not records:
        story.append(
            Paragraph("Note: No seller records are currently stored in the database. Register below contains blank printable rows.", styles["notice"])
        )
        story.append(Spacer(1, 4))
    story.extend([
        register_table,
        Spacer(1, 8),
        summary_table,
        Spacer(1, 8),
        _build_signature_block("Seller Signature", "Mandi Agent / Accountant Signature", total_w, styles),
    ])

    doc.build(story, canvasmaker=_NumberedCanvas)
    return output_path


def generate_buyer_report_pdf(records: List[Dict[str, Any]]) -> Path:
    """Generate AGRI NEXUS — BUYER PURCHASE & PAYMENT REGISTER PDF in backend/reports/buyer-reports/."""
    ensure_report_dirs()
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    output_path = BUYER_REPORTS_DIR / f"buyer_register_{stamp}_{uuid.uuid4().hex[:6]}.pdf"

    styles = _register_styles()
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=landscape(A4),
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=11 * mm,
        bottomMargin=14 * mm,
        title="AGRI NEXUS — BUYER PURCHASE & PAYMENT REGISTER",
    )

    first = records[0] if records else {}
    unique_buyers = {str(r.get("buyer_name") or "").strip() for r in records if r.get("buyer_name")}
    unique_markets = {str(r.get("location") or "").strip() for r in records if r.get("location")}

    header_buyer = first.get("buyer_name", "N/A") if len(unique_buyers) == 1 else (f"All Buyers ({len(unique_buyers)})" if unique_buyers else "N/A")
    header_market = first.get("location", "N/A") if len(unique_markets) == 1 else (f"Multiple Mandis ({len(unique_markets)})" if unique_markets else "N/A")
    header_mobile = first.get("contact_details", "N/A") if len(unique_buyers) == 1 else "See Register Rows"
    header_id = first.get("id", "N/A") if len(records) == 1 else f"{len(records)} Records"

    # Landscape A4 usable width = 297 - 20 = 277 mm
    total_w = 277 * mm
    meta_table = Table(
        [
            [
                Paragraph(f"<b>Buyer / Company Name:</b> {header_buyer}", styles["meta"]),
                Paragraph(f"<b>Date:</b> {generated_at}", styles["meta"]),
                Paragraph(f"<b>Market / Mandi Name:</b> {header_market}", styles["meta"]),
            ],
            [
                Paragraph(f"<b>Mobile Number:</b> {header_mobile}", styles["meta"]),
                Paragraph(f"<b>Buyer ID:</b> {header_id}", styles["meta"]),
                Paragraph(f"<b>Total Buyer Records:</b> {len(records)}", styles["meta"]),
            ],
        ],
        colWidths=[total_w * 0.36, total_w * 0.32, total_w * 0.32],
    )
    meta_table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), SUMMARY_BG),
            ("BOX", (0, 0), (-1, -1), 0.75, BORDER_GREEN),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER_GREEN),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ])
    )

    headers = [
        "S.No.",
        "Purchase Date",
        "Seller / Farmer Name",
        "Crop Name",
        "Qty / Bags",
        "Net Weight (Qtl)",
        "Rate / Unit (₹)",
        "Gross Purchase (₹)",
        "Mandi Charges (₹)",
        "Total Payable (₹)",
        "Amount Paid (₹)",
        "Payment Mode",
        "Pending Balance (₹)",
        "Seller / Agent & Signature",
    ]
    col_widths = [
        9 * mm, 18 * mm, 24 * mm, 18 * mm, 15 * mm, 18 * mm, 19 * mm,
        22 * mm, 19 * mm, 22 * mm, 21 * mm, 18 * mm, 21 * mm, 33 * mm,
    ]

    total_purchase = 0.0
    total_charges = 0.0
    total_payable_sum = 0.0
    total_cash_paid = 0.0
    total_online_paid = 0.0
    total_outstanding = 0.0

    rows: List[List[str]] = []
    for idx, rec in enumerate(records, start=1):
        weight = _num(rec.get("required_quantity_quintals"))
        rate = _num(rec.get("expected_price"))
        mandi_chg = _num(rec.get("mandi_charges")) or 0.0
        other_chg = _num(rec.get("other_charges")) or 0.0
        charges = mandi_chg + other_chg

        gross = (weight * rate) if (weight is not None and rate is not None) else None
        payable = (gross + charges) if gross is not None else None
        paid = _num(rec.get("amount_paid"))
        if paid is None and payable is not None:
            paid = 0.0
        pending = max(0.0, payable - paid) if (payable is not None and paid is not None) else None

        mode = str(rec.get("payment_mode") or "").strip() or "N/A"
        mode_upper = mode.upper()

        if gross is not None and payable is not None:
            total_purchase += gross
            total_charges += charges
            total_payable_sum += payable
        if paid is not None:
            if mode_upper == "CASH":
                total_cash_paid += paid
            elif mode_upper in {"UPI", "BANK", "ONLINE"}:
                total_online_paid += paid
        if pending is not None:
            total_outstanding += pending

        buyer_label = str(rec.get("buyer_name") or "N/A")
        seller_name = str(rec.get("seller_farmer_name") or "").strip() or "N/A"
        status_label = str(rec.get("purchase_status") or "N/A")
        agent_sig = f"{buyer_label} ({status_label})"

        rows.append([
            str(idx),
            _fmt_date(rec.get("request_date")),
            seller_name,
            str(rec.get("commodity") or "N/A"),
            str(rec.get("quantity_bags") or "N/A"),
            _fmt_qty(weight),
            _fmt_rs(rate),
            _fmt_rs(gross),
            _fmt_rs(charges) if gross is not None else "N/A",
            _fmt_rs(payable),
            _fmt_rs(paid),
            mode,
            _fmt_rs(pending),
            agent_sig,
        ])

    register_table = _build_register_table(
        headers=headers,
        rows=rows,
        col_widths=col_widths,
        numeric_cols={5, 6, 7, 8, 9, 10, 12},
        center_cols={0, 1, 11},
        styles=styles,
    )

    summary_table = Table(
        [
            [
                Paragraph("SUMMARY &amp; BALANCE CHECK", styles["summary_title"]),
                "",
                "",
            ],
            [
                Paragraph(f"<b>Total Purchase Amount (₹):</b> ₹{_fmt_rs(total_purchase)}", styles["summary_item"]),
                Paragraph(f"<b>Total Mandi Charges (₹):</b> ₹{_fmt_rs(total_charges)}", styles["summary_item"]),
                Paragraph(f"<b>Total Amount Payable (₹):</b> ₹{_fmt_rs(total_payable_sum)}", styles["summary_item"]),
            ],
            [
                Paragraph(f"<b>Total Cash Paid (₹):</b> ₹{_fmt_rs(total_cash_paid)}", styles["summary_item"]),
                Paragraph(f"<b>Total Online / Bank Paid (₹):</b> ₹{_fmt_rs(total_online_paid)}", styles["summary_item"]),
                Paragraph(f"<b>Total Outstanding Balance (₹):</b> ₹{_fmt_rs(total_outstanding)}", styles["summary_item"]),
            ],
        ],
        colWidths=[total_w / 3.0, total_w / 3.0, total_w / 3.0],
    )
    summary_table.setStyle(
        TableStyle([
            ("SPAN", (0, 0), (-1, 0)),
            ("BACKGROUND", (0, 0), (-1, 0), LIGHT_GREEN_BG),
            ("BACKGROUND", (0, 1), (-1, -1), SUMMARY_BG),
            ("BOX", (0, 0), (-1, -1), 0.9, DARK_GREEN),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, BORDER_GREEN),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ])
    )

    story: List[Any] = [
        Paragraph("AGRI NEXUS &mdash; BUYER PURCHASE &amp; PAYMENT REGISTER", styles["title"]),
        Paragraph("Official Buyer Crop Purchase, Mandi Charges &amp; Payment Ledger", styles["subtitle"]),
        meta_table,
        Spacer(1, 6),
    ]
    if not records:
        story.append(
            Paragraph("Note: No buyer records are currently stored in the database. Register below contains blank printable rows.", styles["notice"])
        )
        story.append(Spacer(1, 4))
    story.extend([
        register_table,
        Spacer(1, 8),
        summary_table,
        Spacer(1, 8),
        _build_signature_block("Buyer Signature", "Seller / Mandi Agent Signature", total_w, styles),
    ])

    doc.build(story, canvasmaker=_NumberedCanvas)
    return output_path
