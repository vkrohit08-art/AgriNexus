"""Transactional SMS gateway integration (Twilio & MSG91) for AGRI NEXUS."""
from __future__ import annotations

import base64
import json
import logging
import os
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, Optional, Tuple

logger = logging.getLogger("agrimind.sms")


def format_buyer_request_sms(
    company_name: str,
    commodity: str,
    quantity_quintals: Optional[float],
    order_ref: str,
    status: str = "REQUESTED",
    request_type: str = "crop_purchase",
) -> str:
    """Format transactional SMS body for a new buyer request."""
    if request_type == "crop_purchase" and quantity_quintals is not None:
        product_line = commodity
        qty_line = f"{quantity_quintals:g} Quintals"
    else:
        product_line = "Real-estate / Land Enquiry"
        qty_line = "N/A"
    return (
        "AGRI NEXUS - New Buyer Request\n\n"
        f"Buyer: {company_name}\n"
        f"Product: {product_line}\n"
        f"Quantity: {qty_line}\n"
        f"Reference: {order_ref}\n"
        f"Status: {status}\n\n"
        "Please contact the buyer for further details."
    )


def format_buyer_cancel_sms(
    company_name: str,
    commodity: str,
    order_ref: str,
    request_type: str = "crop_purchase",
) -> str:
    """Format transactional SMS body for a cancelled buyer request."""
    product_line = commodity if request_type == "crop_purchase" else "Real-estate / Land Enquiry"
    return (
        "AGRI NEXUS - Buyer Request Cancelled\n\n"
        f"Buyer: {company_name}\n"
        f"Product: {product_line}\n"
        f"Reference: {order_ref}\n"
        "Status: CANCELLED"
    )


def get_sms_gateway_status() -> Dict[str, Any]:
    """Return configured SMS gateway status without exposing secrets."""
    twilio_sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    twilio_token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    twilio_from = os.environ.get("TWILIO_FROM_NUMBER", "").strip()
    twilio_ready = bool(twilio_sid and twilio_token and twilio_from)

    msg91_key = os.environ.get("MSG91_AUTH_KEY", "").strip()
    msg91_order_tpl = os.environ.get("MSG91_ORDER_TEMPLATE_ID", "").strip()
    msg91_cancel_tpl = os.environ.get("MSG91_CANCEL_TEMPLATE_ID", "").strip()
    msg91_offer_tpl = os.environ.get("MSG91_FARMER_OFFER_TEMPLATE_ID", "").strip()
    msg91_ready = bool(msg91_key and msg91_order_tpl)

    provider = "Twilio" if twilio_ready else ("MSG91" if msg91_ready else "none")
    return {
        "provider": provider,
        "configured": twilio_ready or msg91_ready,
        "order_sms_ready": twilio_ready or bool(msg91_key and msg91_order_tpl),
        "cancellation_sms_ready": twilio_ready or bool(msg91_key and msg91_cancel_tpl),
        "farmer_offer_sms_ready": twilio_ready or bool(msg91_key and msg91_offer_tpl),
    }


def _send_via_twilio(phone_digits: str, message_body: str) -> Tuple[str, str, str]:
    sid = os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
    token = os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
    from_number = os.environ.get("TWILIO_FROM_NUMBER", "").strip()
    to_number = f"+{phone_digits}" if not phone_digits.startswith("+") else phone_digits

    url = f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json"
    form_data = urllib.parse.urlencode({
        "To": to_number,
        "From": from_number,
        "Body": message_body,
    }).encode("utf-8")
    auth_bytes = base64.b64encode(f"{sid}:{token}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        url,
        data=form_data,
        headers={
            "Authorization": f"Basic {auth_bytes}",
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        msg_sid = payload.get("sid")
        if msg_sid:
            return "accepted", f"SMS accepted by Twilio (SID: {msg_sid}).", "Twilio"
        detail = str(payload.get("message", "Twilio did not return a message SID."))[:240]
        logger.warning("Twilio SMS rejected: %s", detail)
        return "failed", detail, "Twilio"
    except urllib.error.HTTPError as exc:
        err_text = exc.read().decode("utf-8", errors="replace")
        logger.error("Twilio HTTP error %s: %s", exc.code, err_text[:200])
        return "failed", f"Twilio error {exc.code}: {err_text[:180]}", "Twilio"
    except Exception as exc:
        logger.error("Twilio request failed: %s", exc)
        return "failed", f"Twilio request failed: {str(exc)[:180]}", "Twilio"


def _send_via_msg91(
    phone_digits: str,
    template_id_env: str,
    order_ref: str,
    summary: str,
    variables: Optional[Dict[str, str]] = None,
) -> Tuple[str, str, str]:
    auth_key = os.environ.get("MSG91_AUTH_KEY", "").strip()
    template_id = os.environ.get(template_id_env, "").strip()
    sender_id = os.environ.get("MSG91_SENDER_ID", "").strip()
    if not auth_key or not template_id:
        return (
            "not_configured",
            "SMS not sent: configure MSG91 (or Twilio) credentials in backend/.env.",
            "none",
        )
    recipient: Dict[str, Any] = {
        "mobiles": phone_digits,
        "VAR1": order_ref,
        "VAR2": summary[:40],
    }
    if variables:
        recipient.update(variables)
    body: Dict[str, Any] = {
        "template_id": template_id,
        "realTimeResponse": "1",
        "recipients": [recipient],
    }
    if sender_id:
        body["sender"] = sender_id
    req = urllib.request.Request(
        "https://control.msg91.com/api/v5/flow",
        data=json.dumps(body).encode("utf-8"),
        headers={
            "authkey": auth_key,
            "accept": "application/json",
            "content-type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            result = json.loads(resp.read().decode("utf-8"))
        if str(result.get("type", "")).lower() == "success" or result.get("status") == "success":
            return "accepted", str(result.get("message", "SMS request accepted by MSG91."))[:240], "MSG91"
        detail = str(result.get("message", "MSG91 did not accept the SMS request."))[:240]
        logger.warning("MSG91 SMS rejected: %s", detail)
        return "failed", detail, "MSG91"
    except urllib.error.HTTPError as exc:
        err_text = exc.read().decode("utf-8", errors="replace")
        logger.error("MSG91 HTTP error %s: %s", exc.code, err_text[:200])
        return "failed", f"MSG91 error {exc.code}: {err_text[:180]}", "MSG91"
    except Exception as exc:
        logger.error("MSG91 request failed: %s", exc)
        return "failed", f"MSG91 request failed: {str(exc)[:180]}", "MSG91"


def send_transactional_sms(
    phone_digits: str,
    message_body: str,
    template_id_env: str,
    order_ref: str,
    summary: str,
    variables: Optional[Dict[str, str]] = None,
) -> Tuple[str, str, str]:
    """Send SMS via configured gateway (Twilio first if configured, else MSG91)."""
    twilio_ready = bool(
        os.environ.get("TWILIO_ACCOUNT_SID", "").strip()
        and os.environ.get("TWILIO_AUTH_TOKEN", "").strip()
        and os.environ.get("TWILIO_FROM_NUMBER", "").strip()
    )
    if twilio_ready:
        return _send_via_twilio(phone_digits, message_body)
    return _send_via_msg91(phone_digits, template_id_env, order_ref, summary, variables)
