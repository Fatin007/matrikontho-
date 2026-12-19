"""The last risk result, for an ESP32 that blinks LEDs each time someone presses "ঝুঁকি মূল্যায়ন করুন".

The device polls GET /iot/latest with the X-Device-Key header; the browser never talks to it.
It gets only a counter and the risk level: no names, phones or what anyone said.
Firmware: redesign/iot/esp32/.
"""

import hmac
import os
import threading
from datetime import datetime, timezone

from fastapi import APIRouter, Header, HTTPException, status

router = APIRouter(prefix="/iot", tags=["iot"])

# shortcut: in memory and per process, so it resets on restart and needs a single instance;
# move it to a Supabase row if the API runs more than one instance.
_lock = threading.Lock()
_latest = {"seq": 0, "risk_level": None, "at": None}


def record(risk_level: str) -> None:
    """Called by /screening/assess after every assessment."""
    with _lock:
        _latest["seq"] += 1
        _latest["risk_level"] = risk_level if risk_level in ("HIGH", "MODERATE", "LOW", "UNKNOWN") else "UNKNOWN"
        _latest["at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")


@router.get("/latest")
def latest(x_device_key: str = Header(default="")) -> dict:
    key = os.getenv("IOT_DEVICE_KEY", "").strip()
    if not key:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "IoT is not set up (IOT_DEVICE_KEY).")
    if not hmac.compare_digest(x_device_key.encode(), key.encode()):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong device key.")
    with _lock:
        return dict(_latest)
